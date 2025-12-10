---
sidebar_position: 4
---

# Chapter 3: Integrated Sensor Simulation Pipelines

## Overview

This chapter focuses on creating integrated sensor simulation pipelines that work seamlessly across both Gazebo and Unity environments. You'll learn to implement realistic sensor models, synchronize data between simulation platforms, and create synthetic datasets for AI training.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Implement realistic sensor models for LiDAR, cameras, and IMUs in both Gazebo and Unity
2. Create synchronized sensor data streams across simulation platforms
3. Generate synthetic datasets for AI model training
4. Validate sensor simulation accuracy against real-world data
5. Design sensor fusion algorithms for multi-sensor systems

## Multi-Platform Sensor Architecture

Creating sensor simulations that work across both Gazebo and Unity requires a unified approach to sensor modeling and data representation.

### Common Sensor Data Format

```python
# sensor_formats.py
import numpy as np
from dataclasses import dataclass
from typing import List, Optional
from datetime import datetime

@dataclass
class SensorReading:
    """Base class for sensor readings"""
    timestamp: datetime
    sensor_id: str
    frame_id: str

@dataclass
class CameraReading(SensorReading):
    """Camera sensor reading"""
    width: int
    height: int
    image_data: np.ndarray  # RGB image data
    encoding: str = "rgb8"
    camera_info: Optional[dict] = None

@dataclass
class LidarReading(SensorReading):
    """LiDAR sensor reading"""
    ranges: List[float]
    intensities: Optional[List[float]] = None
    angle_min: float = -np.pi
    angle_max: float = np.pi
    angle_increment: float = 0.01
    range_min: float = 0.1
    range_max: float = 30.0

@dataclass
class ImuReading(SensorReading):
    """IMU sensor reading"""
    orientation_x: float
    orientation_y: float
    orientation_z: float
    orientation_w: float
    angular_velocity_x: float
    angular_velocity_y: float
    angular_velocity_z: float
    linear_acceleration_x: float
    linear_acceleration_y: float
    linear_acceleration_z: float
```

## LiDAR Simulation in Gazebo

Gazebo provides realistic LiDAR simulation through its sensor plugins with configurable parameters.

### Gazebo LiDAR Sensor Configuration

```xml
<!-- In URDF/SDF file -->
<gazebo reference="lidar_link">
  <sensor type="ray" name="lidar_sensor">
    <pose>0 0 0 0 0 0</pose>
    <visualize>true</visualize>
    <update_rate>10</update_rate>
    <ray>
      <scan>
        <horizontal>
          <samples>720</samples>
          <resolution>1</resolution>
          <min_angle>-3.14159</min_angle> <!-- -π -->
          <max_angle>3.14159</max_angle>   <!-- π -->
        </horizontal>
      </scan>
      <range>
        <min>0.1</min>
        <max>30.0</max>
        <resolution>0.01</resolution>
      </range>
    </ray>
    <plugin name="lidar_controller" filename="libgazebo_ros_ray_sensor.so">
      <ros>
        <namespace>/gazebo</namespace>
        <remapping>~/out:=/gazebo/lidar_scan</remapping>
      </ros>
      <output_type>sensor_msgs/LaserScan</output_type>
    </plugin>
  </sensor>
</gazebo>
```

### Advanced LiDAR Simulation Node

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan
import numpy as np
from scipy.spatial.transform import Rotation as R
import threading

class AdvancedLidarSimulator(Node):
    def __init__(self):
        super().__init__('advanced_lidar_simulator')

        # Parameters
        self.declare_parameter('scan_frequency', 10.0)
        self.declare_parameter('horizontal_samples', 720)
        self.declare_parameter('range_min', 0.1)
        self.declare_parameter('range_max', 30.0)
        self.declare_parameter('noise_sigma', 0.02)

        # Get parameters
        self.scan_frequency = self.get_parameter('scan_frequency').value
        self.horizontal_samples = self.get_parameter('horizontal_samples').value
        self.range_min = self.get_parameter('range_min').value
        self.range_max = self.get_parameter('range_max').value
        self.noise_sigma = self.get_parameter('noise_sigma').value

        # Create publisher
        self.scan_publisher = self.create_publisher(
            LaserScan,
            '/simulated_lidar/scan',
            10
        )

        # Create timer for scanning
        self.scan_timer = self.create_timer(
            1.0 / self.scan_frequency,
            self.scan_callback
        )

        # Simulated environment representation
        self.environment = self.initialize_environment()

        # Lock for thread safety
        self.env_lock = threading.Lock()

    def initialize_environment(self):
        """Initialize a simple simulated environment"""
        # Create simple environment with walls and obstacles
        environment = {
            'walls': [
                {'center': [0, 10, 0], 'size': [20, 0.1, 2]},
                {'center': [0, -10, 0], 'size': [20, 0.1, 2]},
                {'center': [10, 0, 0], 'size': [0.1, 20, 2]},
                {'center': [-10, 0, 0], 'size': [0.1, 20, 2]},
            ],
            'obstacles': [
                {'center': [3, 3, 0], 'size': [1, 1, 1]},
                {'center': [-4, -2, 0], 'size': [1.5, 0.8, 1.2]},
            ]
        }
        return environment

    def ray_intersect_box(self, ray_origin, ray_direction, box_center, box_size):
        """Calculate intersection of ray with axis-aligned box"""
        # Calculate intersection with box faces
        t_min = (box_center[0] - box_size[0]/2 - ray_origin[0]) / ray_direction[0]
        t_max = (box_center[0] + box_size[0]/2 - ray_origin[0]) / ray_direction[0]

        if t_min > t_max:
            t_min, t_max = t_max, t_min

        ty_min = (box_center[1] - box_size[1]/2 - ray_origin[1]) / ray_direction[1]
        ty_max = (box_center[1] + box_size[1]/2 - ray_origin[1]) / ray_direction[1]

        if ty_min > ty_max:
            ty_min, ty_max = ty_max, ty_min

        if t_min > ty_max or ty_min > t_max:
            return None

        t_min = max(t_min, ty_min)
        t_max = min(t_max, ty_max)

        # Calculate z intersection
        tz_min = (box_center[2] - box_size[2]/2 - ray_origin[2]) / ray_direction[2]
        tz_max = (box_center[2] + box_size[2]/2 - ray_origin[2]) / ray_direction[2]

        if tz_min > tz_max:
            tz_min, tz_max = tz_max, tz_min

        if t_min > tz_max or tz_min > t_max:
            return None

        t_min = max(t_min, tz_min)
        t_max = min(t_max, tz_max)

        if t_max < 0:
            return None

        # Return the nearest intersection
        t = t_min if t_min > 0 else t_max
        return t

    def simulate_scan(self, robot_position, robot_orientation):
        """Simulate LiDAR scan from robot position"""
        with self.env_lock:
            ranges = []
            angle_min = -np.pi
            angle_max = np.pi
            angle_increment = (angle_max - angle_min) / self.horizontal_samples

            # Robot position and orientation
            robot_pos = np.array(robot_position)
            rot = R.from_quat(robot_orientation)

            for i in range(self.horizontal_samples):
                angle = angle_min + i * angle_increment

                # Calculate ray direction in robot frame
                ray_direction_robot = np.array([np.cos(angle), np.sin(angle), 0])

                # Transform to world frame
                ray_direction_world = rot.apply(ray_direction_robot)

                # Calculate intersection distances
                min_distance = self.range_max
                for wall in self.environment['walls']:
                    t = self.ray_intersect_box(robot_pos, ray_direction_world,
                                              wall['center'], wall['size'])
                    if t and t < min_distance and t > 0:
                        min_distance = t

                for obstacle in self.environment['obstacles']:
                    t = self.ray_intersect_box(robot_pos, ray_direction_world,
                                              obstacle['center'], obstacle['size'])
                    if t and t < min_distance and t > 0:
                        min_distance = t

                # Add noise to the measurement
                if min_distance < self.range_max:
                    noise = np.random.normal(0, self.noise_sigma)
                    min_distance = max(self.range_min, min_distance + noise)

                ranges.append(min_distance)

        return ranges

    def scan_callback(self):
        """Publish simulated LiDAR scan"""
        # Get current robot position (in a real system, this would come from TF or odometry)
        robot_position = [0.0, 0.0, 0.5]  # Example position
        robot_orientation = [0.0, 0.0, 0.0, 1.0]  # Example orientation (w, x, y, z)

        # Simulate the scan
        ranges = self.simulate_scan(robot_position, robot_orientation)

        # Create LaserScan message
        scan_msg = LaserScan()
        scan_msg.header.stamp = self.get_clock().now().to_msg()
        scan_msg.header.frame_id = 'lidar_frame'
        scan_msg.angle_min = -np.pi
        scan_msg.angle_max = np.pi
        scan_msg.angle_increment = (2 * np.pi) / len(ranges)
        scan_msg.time_increment = 0.0
        scan_msg.scan_time = 1.0 / self.scan_frequency
        scan_msg.range_min = self.range_min
        scan_msg.range_max = self.range_max
        scan_msg.ranges = ranges

        # Publish the scan
        self.scan_publisher.publish(scan_msg)

def main(args=None):
    rclpy.init(args=args)
    lidar_sim = AdvancedLidarSimulator()

    try:
        rclpy.spin(lidar_sim)
    except KeyboardInterrupt:
        pass
    finally:
        lidar_sim.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Camera Simulation in Unity

Unity provides advanced camera simulation with realistic rendering capabilities.

### Unity Camera Simulation with Depth

```csharp
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
using RosMessageTypes.Sensor;
using System.Collections;
using Unity.Robotics.ROSTCPConnector.ROSGeometry;

public class UnityCameraSimulator : MonoBehaviour
{
    [Header("ROS Configuration")]
    public string imageTopic = "/unity_camera/image_raw";
    public string depthTopic = "/unity_camera/depth_image";
    public string infoTopic = "/unity_camera/camera_info";

    [Header("Camera Settings")]
    public int imageWidth = 640;
    public int imageHeight = 480;
    public float publishRate = 10.0f; // Hz

    [Header("Camera Intrinsics")]
    public float fx = 525.0f; // Focal length x
    public float fy = 525.0f; // Focal length y
    public float cx = 319.5f; // Principal point x
    public float cy = 239.5f; // Principal point y

    ROSConnection ros;
    Camera cam;
    RenderTexture renderTexture;
    RenderTexture depthTexture;
    Texture2D texture2D;
    Texture2D depthTexture2D;

    void Start()
    {
        ros = ROSConnection.GetOrCreateInstance();
        cam = GetComponent<Camera>();

        // Create render textures for color and depth
        renderTexture = new RenderTexture(imageWidth, imageHeight, 24);
        depthTexture = new RenderTexture(imageWidth, imageHeight, 24);
        depthTexture.format = RenderTextureFormat.Depth;

        cam.targetTexture = renderTexture;

        // Set up camera intrinsics
        SetupCameraIntrinsics();

        // Start capture coroutine
        StartCoroutine(CaptureAndPublish());
    }

    void SetupCameraIntrinsics()
    {
        // Configure camera based on intrinsics
        float aspect = (float)imageWidth / (float)imageHeight;
        cam.fieldOfView = 2 * Mathf.Atan(imageHeight / (2 * fy)) * Mathf.Rad2Deg;
    }

    IEnumerator CaptureAndPublish()
    {
        while (true)
        {
            yield return new WaitForEndOfFrame();

            // Capture color image
            RenderTexture.active = renderTexture;
            if (texture2D == null)
            {
                texture2D = new Texture2D(imageWidth, imageHeight, TextureFormat.RGB24, false);
            }
            texture2D.ReadPixels(new Rect(0, 0, imageWidth, imageHeight), 0, 0);
            texture2D.Apply();

            // Convert to ROS message and publish
            byte[] imageBytes = texture2D.EncodeToPNG();
            ImageMsg rosImage = new ImageMsg();
            rosImage.header = new std_msgs.HeaderMsg();
            rosImage.header.stamp = new builtin_interfaces.TimeMsg();
            rosImage.header.frame_id = "unity_camera_optical_frame";
            rosImage.height = (uint)imageHeight;
            rosImage.width = (uint)imageWidth;
            rosImage.encoding = "rgb8";
            rosImage.is_bigendian = 0;
            rosImage.step = (uint)(imageWidth * 3);
            rosImage.data = imageBytes;

            ros.Publish(imageTopic, rosImage);

            // Capture and publish depth image
            yield return new WaitForEndOfFrame();
            CaptureAndPublishDepth();

            yield return new WaitForSeconds(1.0f / publishRate);
        }
    }

    void CaptureAndPublishDepth()
    {
        // Set camera to depth rendering mode
        cam.depthTextureMode = DepthTextureMode.Depth;

        // Capture depth texture
        RenderTexture.active = depthTexture;
        if (depthTexture2D == null)
        {
            depthTexture2D = new Texture2D(imageWidth, imageHeight, TextureFormat.RFloat, false);
        }
        depthTexture2D.ReadPixels(new Rect(0, 0, imageWidth, imageHeight), 0, 0);
        depthTexture2D.Apply();

        // Process depth data
        Color[] depthColors = depthTexture2D.GetPixels();
        float[] depthValues = new float[depthColors.Length];

        for (int i = 0; i < depthColors.Length; i++)
        {
            depthValues[i] = depthColors[i].r; // Depth is stored in red channel
        }

        // Create depth image message
        ImageMsg depthImage = new ImageMsg();
        depthImage.header = new std_msgs.HeaderMsg();
        depthImage.header.stamp = new builtin_interfaces.TimeMsg();
        depthImage.header.frame_id = "unity_camera_optical_frame";
        depthImage.height = (uint)imageHeight;
        depthImage.width = (uint)imageWidth;
        depthImage.encoding = "32FC1"; // 32-bit float, 1 channel
        depthImage.is_bigendian = 0;
        depthImage.step = (uint)(imageWidth * 4); // 4 bytes per float

        // Convert float array to byte array for ROS message
        byte[] depthBytes = new byte[depthValues.Length * 4];
        for (int i = 0; i < depthValues.Length; i++)
        {
            byte[] floatBytes = System.BitConverter.GetBytes(depthValues[i]);
            System.Buffer.BlockCopy(floatBytes, 0, depthBytes, i * 4, 4);
        }

        depthImage.data = depthBytes;

        ros.Publish(depthTopic, depthImage);
    }

    void OnDestroy()
    {
        if (renderTexture != null)
        {
            renderTexture.Release();
        }
        if (depthTexture != null)
        {
            depthTexture.Release();
        }
    }
}
```

## Sensor Fusion and Synchronization

Creating synchronized sensor data streams across platforms requires careful timing and coordination.

### Sensor Fusion Node

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan, Image, Imu, PointCloud2
from geometry_msgs.msg import PointStamped
from std_msgs.msg import Header
from message_filters import ApproximateTimeSynchronizer, Subscriber
import numpy as np
from scipy.spatial.transform import Rotation as R
import threading
from collections import deque

class SensorFusionNode(Node):
    def __init__(self):
        super().__init__('sensor_fusion_node')

        # Parameters
        self.declare_parameter('buffer_size', 100)
        self.declare_parameter('sync_tolerance', 0.1)  # seconds

        self.buffer_size = self.get_parameter('buffer_size').value
        self.sync_tolerance = self.get_parameter('sync_tolerance').value

        # Create synchronized subscribers
        self.lidar_sub = Subscriber(self, LaserScan, '/simulated_lidar/scan')
        self.imu_sub = Subscriber(self, Imu, '/simulated_imu/data')
        self.camera_sub = Subscriber(self, Image, '/unity_camera/image_raw')

        # Synchronize messages approximately
        self.ts = ApproximateTimeSynchronizer(
            [self.lidar_sub, self.imu_sub, self.camera_sub],
            queue_size=10,
            slop=self.sync_tolerance
        )
        self.ts.registerCallback(self.sync_callback)

        # Publishers for fused data
        self.fused_cloud_pub = self.create_publisher(
            PointCloud2,
            '/fused_pointcloud',
            10
        )
        self.fused_data_pub = self.create_publisher(
            PointStamped,
            '/fused_sensor_data',
            10
        )

        # Data buffers
        self.lidar_buffer = deque(maxlen=self.buffer_size)
        self.imu_buffer = deque(maxlen=self.buffer_size)
        self.camera_buffer = deque(maxlen=self.buffer_size)

        # Lock for thread safety
        self.data_lock = threading.Lock()

    def sync_callback(self, lidar_msg, imu_msg, camera_msg):
        """Process synchronized sensor data"""
        self.get_logger().info(f"Received synchronized data: "
                              f"Lidar timestamp {lidar_msg.header.stamp.sec}, "
                              f"IMU timestamp {imu_msg.header.stamp.sec}, "
                              f"Camera timestamp {camera_msg.header.stamp.sec}")

        # Store synchronized data in buffers
        with self.data_lock:
            # Process LiDAR data
            lidar_data = {
                'timestamp': lidar_msg.header.stamp,
                'ranges': lidar_msg.ranges,
                'angle_min': lidar_msg.angle_min,
                'angle_max': lidar_msg.angle_max,
                'angle_increment': lidar_msg.angle_increment
            }
            self.lidar_buffer.append(lidar_data)

            # Process IMU data
            imu_data = {
                'timestamp': imu_msg.header.stamp,
                'orientation': [
                    imu_msg.orientation.x,
                    imu_msg.orientation.y,
                    imu_msg.orientation.z,
                    imu_msg.orientation.w
                ],
                'angular_velocity': [
                    imu_msg.angular_velocity.x,
                    imu_msg.angular_velocity.y,
                    imu_msg.angular_velocity.z
                ],
                'linear_acceleration': [
                    imu_msg.linear_acceleration.x,
                    imu_msg.linear_acceleration.y,
                    imu_msg.linear_acceleration.z
                ]
            }
            self.imu_buffer.append(imu_data)

            # Process camera data (simplified - just store header info)
            camera_data = {
                'timestamp': camera_msg.header.stamp,
                'width': camera_msg.width,
                'height': camera_msg.height,
                'encoding': camera_msg.encoding
            }
            self.camera_buffer.append(camera_data)

        # Perform fusion operations
        self.perform_sensor_fusion(lidar_data, imu_data, camera_data)

    def perform_sensor_fusion(self, lidar_data, imu_data, camera_data):
        """Perform basic sensor fusion operations"""
        # Example: Transform LiDAR points using IMU orientation
        try:
            # Get rotation from IMU
            quat = imu_data['orientation']
            rotation = R.from_quat([quat[0], quat[1], quat[2], quat[3]])

            # Generate 3D points from LiDAR ranges
            points_3d = []
            for i, range_val in enumerate(lidar_data['ranges']):
                if not np.isnan(range_val) and range_val > 0 and range_val < 30:
                    # Calculate angle for this ray
                    angle = lidar_data['angle_min'] + i * lidar_data['angle_increment']

                    # Convert to 3D point in LiDAR frame
                    x = range_val * np.cos(angle)
                    y = range_val * np.sin(angle)
                    z = 0  # Assuming 2D LiDAR

                    point_2d = np.array([x, y, z])

                    # Transform to world frame using IMU orientation
                    point_3d = rotation.apply(point_2d)
                    points_3d.append(point_3d)

            # Publish fused point cloud
            if points_3d:
                self.publish_fused_pointcloud(points_3d, lidar_data['timestamp'])

        except Exception as e:
            self.get_logger().error(f"Error in sensor fusion: {e}")

    def publish_fused_pointcloud(self, points_3d, timestamp):
        """Publish fused point cloud"""
        # This is a simplified example - in practice, you'd create a proper PointCloud2 message
        if points_3d:
            avg_point = np.mean(points_3d, axis=0)

            fused_point = PointStamped()
            fused_point.header.stamp = timestamp
            fused_point.header.frame_id = 'fused_sensor_frame'
            fused_point.point.x = float(avg_point[0])
            fused_point.point.y = float(avg_point[1])
            fused_point.point.z = float(avg_point[2])

            self.fused_data_pub.publish(fused_point)

    def get_fused_data(self):
        """Get the most recent fused sensor data"""
        with self.data_lock:
            if self.lidar_buffer and self.imu_buffer and self.camera_buffer:
                return {
                    'lidar': self.lidar_buffer[-1],
                    'imu': self.imu_buffer[-1],
                    'camera': self.camera_buffer[-1]
                }
        return None

def main(args=None):
    rclpy.init(args=args)
    fusion_node = SensorFusionNode()

    try:
        rclpy.spin(fusion_node)
    except KeyboardInterrupt:
        pass
    finally:
        fusion_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Synthetic Data Generation for AI Training

Creating synthetic datasets from simulation data is crucial for AI model training.

### Synthetic Dataset Generator

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan, Image, PointCloud2
from std_msgs.msg import String
import numpy as np
import cv2
from cv2 import aruco
import json
import os
from datetime import datetime
import threading

class SyntheticDatasetGenerator(Node):
    def __init__(self):
        super().__init__('synthetic_dataset_generator')

        # Parameters
        self.declare_parameter('dataset_path', '/tmp/synthetic_dataset')
        self.declare_parameter('collection_rate', 1.0)  # Hz
        self.declare_parameter('enable_augmentation', True)

        self.dataset_path = self.get_parameter('dataset_path').value
        self.collection_rate = self.get_parameter('collection_rate').value
        self.enable_augmentation = self.get_parameter('enable_augmentation').value

        # Create dataset directory
        os.makedirs(self.dataset_path, exist_ok=True)
        os.makedirs(os.path.join(self.dataset_path, 'images'), exist_ok=True)
        os.makedirs(os.path.join(self.dataset_path, 'lidar'), exist_ok=True)
        os.makedirs(os.path.join(self.dataset_path, 'labels'), exist_ok=True)

        # Subscribers
        self.lidar_sub = self.create_subscription(
            LaserScan, '/simulated_lidar/scan', self.lidar_callback, 10
        )
        self.camera_sub = self.create_subscription(
            Image, '/unity_camera/image_raw', self.camera_callback, 10
        )

        # Publishers
        self.status_pub = self.create_publisher(String, '/dataset_status', 10)

        # Data collection timer
        self.collection_timer = self.create_timer(
            1.0 / self.collection_rate, self.collection_callback
        )

        # Data buffers
        self.latest_lidar = None
        self.latest_camera = None
        self.data_counter = 0
        self.data_lock = threading.Lock()

        # Status
        self.get_logger().info(f"Synthetic dataset generator initialized at: {self.dataset_path}")

    def lidar_callback(self, msg):
        """Store latest LiDAR data"""
        with self.data_lock:
            self.latest_lidar = msg

    def camera_callback(self, msg):
        """Store latest camera data"""
        with self.data_lock:
            self.latest_camera = msg

    def collection_callback(self):
        """Collect synchronized data and save to dataset"""
        with self.data_lock:
            if self.latest_lidar and self.latest_camera:
                # Create data entry
                data_entry = {
                    'timestamp': self.get_clock().now().to_msg(),
                    'data_id': self.data_counter
                }

                # Save camera image
                image_filename = f"image_{self.data_counter:06d}.png"
                image_path = os.path.join(self.dataset_path, 'images', image_filename)

                try:
                    # Convert ROS image to OpenCV format
                    height = self.latest_camera.height
                    width = self.latest_camera.width
                    encoding = self.latest_camera.encoding

                    # Assuming RGB8 encoding
                    if encoding == 'rgb8':
                        image_data = np.frombuffer(self.latest_camera.data, dtype=np.uint8)
                        image_data = image_data.reshape((height, width, 3))

                        # Convert RGB to BGR for OpenCV
                        image_data = cv2.cvtColor(image_data, cv2.COLOR_RGB2BGR)
                        cv2.imwrite(image_path, image_data)

                        data_entry['image_path'] = image_path
                    else:
                        self.get_logger().warn(f"Unsupported image encoding: {encoding}")
                        return
                except Exception as e:
                    self.get_logger().error(f"Error saving image: {e}")
                    return

                # Save LiDAR data
                lidar_filename = f"lidar_{self.data_counter:06d}.json"
                lidar_path = os.path.join(self.dataset_path, 'lidar', lidar_filename)

                lidar_data = {
                    'ranges': [float(r) for r in self.latest_lidar.ranges],
                    'intensities': [float(i) for i in self.latest_lidar.intensities] if self.latest_lidar.intensities else [],
                    'angle_min': self.latest_lidar.angle_min,
                    'angle_max': self.latest_lidar.angle_max,
                    'angle_increment': self.latest_lidar.angle_increment,
                    'time_increment': self.latest_lidar.time_increment,
                    'scan_time': self.latest_lidar.scan_time,
                    'range_min': self.latest_lidar.range_min,
                    'range_max': self.latest_lidar.range_max
                }

                with open(lidar_path, 'w') as f:
                    json.dump(lidar_data, f)

                data_entry['lidar_path'] = lidar_path

                # Generate synthetic labels (example: detect simple shapes in image)
                labels = self.generate_synthetic_labels(image_path, lidar_data)
                labels_filename = f"labels_{self.data_counter:06d}.json"
                labels_path = os.path.join(self.dataset_path, 'labels', labels_filename)

                with open(labels_path, 'w') as f:
                    json.dump(labels, f)

                data_entry['labels_path'] = labels_path

                # Save data entry metadata
                metadata_filename = f"metadata_{self.data_counter:06d}.json"
                metadata_path = os.path.join(self.dataset_path, metadata_filename)

                with open(metadata_path, 'w') as f:
                    json.dump(data_entry, f)

                # Apply data augmentation if enabled
                if self.enable_augmentation:
                    self.apply_augmentations(image_path, labels_path)

                # Increment counter
                self.data_counter += 1

                # Publish status
                status_msg = String()
                status_msg.data = f"Collected {self.data_counter} data samples"
                self.status_pub.publish(status_msg)

                self.get_logger().info(f"Collected data sample {self.data_counter}")

    def generate_synthetic_labels(self, image_path, lidar_data):
        """Generate synthetic labels for the collected data"""
        # This is a simplified example - in practice, this would be more complex
        labels = {
            'objects': [],
            'environment': 'simulated_indoor',
            'timestamp': datetime.now().isoformat()
        }

        # Example: Detect obstacles from LiDAR data
        obstacles = []
        for i, range_val in enumerate(lidar_data['ranges']):
            if not np.isnan(range_val) and 0.1 < range_val < 5.0:  # Valid range
                angle = lidar_data['angle_min'] + i * lidar_data['angle_increment']
                x = range_val * np.cos(angle)
                y = range_val * np.sin(angle)

                if np.sqrt(x**2 + y**2) < 3.0:  # Within 3m
                    obstacles.append({
                        'type': 'obstacle',
                        'position': [float(x), float(y), 0.0],
                        'distance': float(range_val),
                        'angle': float(angle)
                    })

        labels['objects'] = obstacles
        labels['obstacle_count'] = len(obstacles)

        return labels

    def apply_augmentations(self, image_path, labels_path):
        """Apply data augmentations to increase dataset diversity"""
        try:
            # Load image
            image = cv2.imread(image_path)
            if image is None:
                return

            # Apply various augmentations
            augmented_pairs = [
                (image, "original"),
                (cv2.flip(image, 1), "flipped"),  # Horizontal flip
                (cv2.rotate(image, cv2.ROTATE_90_CLOCKWISE), "rotated_90"),
                (cv2.rotate(image, cv2.ROTATE_180), "rotated_180"),
            ]

            # Add brightness variations
            for brightness_factor in [0.8, 1.2]:
                bright_image = np.clip(image * brightness_factor, 0, 255).astype(np.uint8)
                augmented_pairs.append((bright_image, f"brightness_{brightness_factor:.1f}"))

            # Save augmented images
            base_name = os.path.splitext(os.path.basename(image_path))[0]
            for aug_image, suffix in augmented_pairs:
                aug_filename = f"{base_name}_{suffix}.png"
                aug_path = os.path.join(self.dataset_path, 'images', aug_filename)
                cv2.imwrite(aug_path, aug_image)

                # Copy and update corresponding labels if needed
                # (In a real system, labels would need to be transformed accordingly)

        except Exception as e:
            self.get_logger().error(f"Error applying augmentations: {e}")

    def get_dataset_stats(self):
        """Get statistics about the generated dataset"""
        stats = {
            'total_samples': self.data_counter,
            'images_path': os.path.join(self.dataset_path, 'images'),
            'lidar_path': os.path.join(self.dataset_path, 'lidar'),
            'labels_path': os.path.join(self.dataset_path, 'labels'),
            'timestamp': datetime.now().isoformat()
        }
        return stats

def main(args=None):
    rclpy.init(args=args)
    dataset_gen = SyntheticDatasetGenerator()

    try:
        rclpy.spin(dataset_gen)
    except KeyboardInterrupt:
        pass
    finally:
        stats = dataset_gen.get_dataset_stats()
        dataset_gen.get_logger().info(f"Dataset statistics: {stats}")
        dataset_gen.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Hands-on Exercise: Complete Sensor Simulation Pipeline

### Task: Create an integrated sensor simulation system

Create a complete system that:
1. Simulates LiDAR, camera, and IMU sensors in both Gazebo and Unity
2. Synchronizes sensor data across platforms
3. Performs basic sensor fusion
4. Generates synthetic training data

### Implementation Steps:

1. **Setup Gazebo Environment**: Create a world with multiple sensors
2. **Setup Unity Scene**: Create equivalent sensors in Unity
3. **Implement Fusion Node**: Create ROS node for sensor fusion
4. **Create Dataset Generator**: Generate synthetic training data
5. **Validate Results**: Compare sensor outputs and validate accuracy

### Testing Commands:

```bash
# Launch the complete sensor simulation system
ros2 launch sensor_simulation complete_system.launch.py

# Monitor sensor synchronization
ros2 run topic_tools relay_sync /gazebo/lidar_scan /unity/lidar_scan /synced_lidar

# View generated dataset status
ros2 topic echo /dataset_status

# Visualize fused point cloud
rviz2 -d config/sensor_fusion.rviz
```

## Summary

This chapter covered the implementation of integrated sensor simulation pipelines across Gazebo and Unity platforms. You learned to create realistic sensor models, synchronize data streams, perform sensor fusion, and generate synthetic datasets for AI training. These capabilities enable comprehensive testing and development of robotics perception systems in safe, controlled simulation environments.

## Next Steps

In the next module, we'll explore NVIDIA Isaac and how to leverage AI for robotics perception and control, building upon the simulation foundations you've created here.