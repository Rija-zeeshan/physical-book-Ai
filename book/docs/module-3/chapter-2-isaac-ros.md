---
sidebar_position: 3
---

# Chapter 2: Isaac ROS Perception Pipelines

## Overview

NVIDIA Isaac ROS provides a comprehensive set of hardware-accelerated perception packages that leverage GPU computing for real-time robotics applications. This chapter covers Visual Simultaneous Localization and Mapping (VSLAM), stereo vision processing, and navigation pipelines that form the core of robotic perception systems.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Install and configure Isaac ROS packages for perception tasks
2. Implement VSLAM pipelines using Isaac ROS components
3. Process stereo vision data with GPU acceleration
4. Integrate perception outputs with navigation systems
5. Optimize perception pipelines for real-time performance

## Isaac ROS Architecture

Isaac ROS is built on the ROS 2 framework with specialized packages that leverage NVIDIA's GPU computing capabilities:

### Core Perception Packages

1. **Isaac ROS Apriltag**: Fast and accurate fiducial detection
2. **Isaac ROS Stereo DNN**: Deep neural network inference for stereo cameras
3. **Isaac ROS VSLAM**: Visual SLAM with loop closure and relocalization
4. **Isaac ROS ISAAC**: Image scaling, color conversion, and alignment
5. **Isaac ROS NITROS**: NVIDIA Isaac Transport for Optimal Scalability

### Hardware Acceleration

- **CUDA**: Parallel computing platform for GPU acceleration
- **TensorRT**: Deep learning inference optimizer
- **OpenCV**: Optimized computer vision operations
- **OpenGL/Vulkan**: Accelerated rendering and image processing

## Installation and Setup

### System Requirements

- NVIDIA GPU with Compute Capability 6.0 or higher (GTX 1080/RTX series or better)
- CUDA 11.8 or higher
- ROS 2 Humble Hawksbill
- Ubuntu 20.04 or 22.04 (recommended)

### Installation Steps

1. **Install CUDA and NVIDIA Drivers**:
   ```bash
   # Add NVIDIA package repositories
   wget https://developer.download.nvidia.com/compute/cuda/repos/ubuntu2004/x86_64/cuda-ubuntu2004.pin
   sudo mv cuda-ubuntu2004.pin /etc/apt/preferences.d/cuda-repository-pin-600
   sudo apt-key adv --fetch-keys https://developer.download.nvidia.com/compute/cuda/repos/ubuntu2004/x86_64/7fa2af80.pub
   sudo add-apt-repository "deb https://developer.download.nvidia.com/compute/cuda/repos/ubuntu2004/x86_64/ /"
   sudo apt-get update
   sudo apt-get -y install cuda
   ```

2. **Install Isaac ROS Dependencies**:
   ```bash
   sudo apt update
   sudo apt install ros-humble-isaac-ros-common
   sudo apt install ros-humble-isaac-ros-apriltag
   sudo apt install ros-humble-isaac-ros-stereo-dnn
   sudo apt install ros-humble-isaac-ros-vslam
   sudo apt install ros-humble-isaac-ros-isaac
   ```

3. **Verify Installation**:
   ```bash
   # Check available Isaac ROS packages
   ros2 pkg list | grep isaac
   ```

## Isaac ROS VSLAM Implementation

Visual SLAM (Simultaneous Localization and Mapping) enables robots to build maps of unknown environments while simultaneously localizing themselves within those maps.

### VSLAM Pipeline Components

```python
# vslam_pipeline.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo
from geometry_msgs.msg import PoseStamped
from nav_msgs.msg import Odometry
from visualization_msgs.msg import MarkerArray
import cv2
import numpy as np
from cv_bridge import CvBridge
from std_msgs.msg import Header
import message_filters
from tf2_ros import TransformBroadcaster

class IsaacVSLAMNode(Node):
    def __init__(self):
        super().__init__('isaac_vslam_node')

        # Parameters
        self.declare_parameter('publish_rate', 30.0)
        self.declare_parameter('max_features', 1000)
        self.declare_parameter('min_matches', 20)
        self.declare_parameter('relocalization_threshold', 0.5)

        self.publish_rate = self.get_parameter('publish_rate').value
        self.max_features = self.get_parameter('max_features').value
        self.min_matches = self.get_parameter('min_matches').value
        self.relocalization_threshold = self.get_parameter('relocalization_threshold').value

        # CV Bridge for image conversion
        self.cv_bridge = CvBridge()

        # Feature detector and matcher
        self.detector = cv2.SIFT_create(nfeatures=self.max_features)
        self.matcher = cv2.BFMatcher()

        # Camera parameters (will be updated from camera info)
        self.camera_matrix = None
        self.dist_coeffs = None

        # Pose tracking
        self.current_pose = np.eye(4)  # 4x4 transformation matrix
        self.previous_keypoints = None
        self.previous_descriptors = None
        self.map_points = {}  # Track 3D map points

        # Publishers
        self.odom_pub = self.create_publisher(Odometry, '/vslam/odometry', 10)
        self.pose_pub = self.create_publisher(PoseStamped, '/vslam/pose', 10)
        self.map_pub = self.create_publisher(MarkerArray, '/vslam/map', 10)

        # Subscribers with message filters for synchronization
        self.image_sub = message_filters.Subscriber(self, Image, '/camera/image_raw')
        self.info_sub = message_filters.Subscriber(self, CameraInfo, '/camera/camera_info')

        # Time synchronizer
        self.ts = message_filters.ApproximateTimeSynchronizer(
            [self.image_sub, self.info_sub],
            queue_size=10,
            slop=0.1
        )
        self.ts.registerCallback(self.image_callback)

        # TF broadcaster
        self.tf_broadcaster = TransformBroadcaster(self)

        # Processing state
        self.initialized = False
        self.frame_count = 0

    def image_callback(self, image_msg, info_msg):
        """Process synchronized image and camera info"""
        try:
            # Convert ROS image to OpenCV
            cv_image = self.cv_bridge.imgmsg_to_cv2(image_msg, desired_encoding='bgr8')

            # Update camera parameters if not set
            if self.camera_matrix is None:
                self.camera_matrix = np.array(info_msg.k).reshape(3, 3)
                self.dist_coeffs = np.array(info_msg.d)

            # Process VSLAM
            success, pose_update = self.process_frame(cv_image)

            if success:
                # Update current pose
                self.current_pose = self.current_pose @ pose_update

                # Publish odometry
                self.publish_odometry(image_msg.header, self.current_pose)

                # Publish pose
                self.publish_pose(image_msg.header, self.current_pose)

                # Broadcast TF transform
                self.broadcast_transform(image_msg.header, self.current_pose)

                self.frame_count += 1

        except Exception as e:
            self.get_logger().error(f"Error processing image: {e}")

    def process_frame(self, image):
        """Process a single frame for VSLAM"""
        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        # Detect features
        keypoints, descriptors = self.detector.detectAndCompute(gray, None)

        if descriptors is None or len(keypoints) < self.min_matches:
            return False, np.eye(4)

        if not self.initialized:
            # Initialize first frame
            self.previous_keypoints = keypoints
            self.previous_descriptors = descriptors
            self.initialized = True
            return False, np.eye(4)

        # Match features with previous frame
        matches = self.matcher.knnMatch(descriptors, self.previous_descriptors, k=2)

        # Apply Lowe's ratio test
        good_matches = []
        for match_pair in matches:
            if len(match_pair) == 2:
                m, n = match_pair
                if m.distance < 0.75 * n.distance:
                    good_matches.append(m)

        if len(good_matches) < self.min_matches:
            # Need more matches, update previous frame and continue
            self.previous_keypoints = keypoints
            self.previous_descriptors = descriptors
            return False, np.eye(4)

        # Extract matched points
        src_points = np.float32([keypoints[m.queryIdx].pt for m in good_matches]).reshape(-1, 1, 2)
        dst_points = np.float32([self.previous_keypoints[m.trainIdx].pt for m in good_matches]).reshape(-1, 1, 2)

        # Estimate essential matrix and pose
        E, mask = cv2.findEssentialMat(
            src_points,
            dst_points,
            self.camera_matrix,
            cv2.RANSAC,
            threshold=1.0
        )

        if E is not None:
            # Recover pose from essential matrix
            _, R, t, _ = cv2.recoverPose(E, src_points, dst_points, self.camera_matrix)

            # Create transformation matrix
            pose_update = np.eye(4)
            pose_update[:3, :3] = R
            pose_update[:3, 3] = t.flatten()

            # Update previous frame
            self.previous_keypoints = keypoints
            self.previous_descriptors = descriptors

            return True, pose_update
        else:
            return False, np.eye(4)

    def publish_odometry(self, header, pose):
        """Publish odometry message"""
        odom_msg = Odometry()
        odom_msg.header = header
        odom_msg.header.frame_id = "map"
        odom_msg.child_frame_id = "base_link"

        # Set pose
        odom_msg.pose.pose.position.x = pose[0, 3]
        odom_msg.pose.pose.position.y = pose[1, 3]
        odom_msg.pose.pose.position.z = pose[2, 3]

        # Convert rotation matrix to quaternion
        R = pose[:3, :3]
        qw = np.sqrt(max(0, 1 + R[0,0] + R[1,1] + R[2,2])) / 2
        qx = np.sqrt(max(0, 1 + R[0,0] - R[1,1] - R[2,2])) / 2
        qy = np.sqrt(max(0, 1 - R[0,0] + R[1,1] - R[2,2])) / 2
        qz = np.sqrt(max(0, 1 - R[0,0] - R[1,1] + R[2,2])) / 2

        # Ensure positive scalar part
        if qw < 0: qx, qy, qz = -qx, -qy, -qz

        odom_msg.pose.pose.orientation.w = qw
        odom_msg.pose.pose.orientation.x = qx
        odom_msg.pose.pose.orientation.y = qy
        odom_msg.pose.pose.orientation.z = qz

        # Set zero velocity for now (would come from IMU or motion model)
        odom_msg.twist.twist.linear.x = 0.0
        odom_msg.twist.twist.linear.y = 0.0
        odom_msg.twist.twist.linear.z = 0.0
        odom_msg.twist.twist.angular.x = 0.0
        odom_msg.twist.twist.angular.y = 0.0
        odom_msg.twist.twist.angular.z = 0.0

        self.odom_pub.publish(odom_msg)

    def publish_pose(self, header, pose):
        """Publish pose message"""
        pose_msg = PoseStamped()
        pose_msg.header = header
        pose_msg.header.frame_id = "map"

        pose_msg.pose.position.x = pose[0, 3]
        pose_msg.pose.position.y = pose[1, 3]
        pose_msg.pose.position.z = pose[2, 3]

        # Convert rotation matrix to quaternion (same as above)
        R = pose[:3, :3]
        qw = np.sqrt(max(0, 1 + R[0,0] + R[1,1] + R[2,2])) / 2
        qx = np.sqrt(max(0, 1 + R[0,0] - R[1,1] - R[2,2])) / 2
        qy = np.sqrt(max(0, 1 - R[0,0] + R[1,1] - R[2,2])) / 2
        qz = np.sqrt(max(0, 1 - R[0,0] - R[1,1] + R[2,2])) / 2

        if qw < 0: qx, qy, qz = -qx, -qy, -qz

        pose_msg.pose.orientation.w = qw
        pose_msg.pose.orientation.x = qx
        pose_msg.pose.orientation.y = qy
        pose_msg.pose.orientation.z = qz

        self.pose_pub.publish(pose_msg)

    def broadcast_transform(self, header, pose):
        """Broadcast TF transform"""
        from geometry_msgs.msg import TransformStamped
        from tf2_ros import TransformStamped

        t = TransformStamped()
        t.header.stamp = header.stamp
        t.header.frame_id = "map"
        t.child_frame_id = "base_link"

        t.transform.translation.x = pose[0, 3]
        t.transform.translation.y = pose[1, 3]
        t.transform.translation.z = pose[2, 3]

        # Convert rotation matrix to quaternion (same as above)
        R = pose[:3, :3]
        qw = np.sqrt(max(0, 1 + R[0,0] + R[1,1] + R[2,2])) / 2
        qx = np.sqrt(max(0, 1 + R[0,0] - R[1,1] - R[2,2])) / 2
        qy = np.sqrt(max(0, 1 - R[0,0] + R[1,1] - R[2,2])) / 2
        qz = np.sqrt(max(0, 1 - R[0,0] - R[1,1] + R[2,2])) / 2

        if qw < 0: qx, qy, qz = -qx, -qy, -qz

        t.transform.rotation.w = qw
        t.transform.rotation.x = qx
        t.transform.rotation.y = qy
        t.transform.rotation.z = qz

        self.tf_broadcaster.sendTransform(t)

def main(args=None):
    rclpy.init(args=args)
    vslam_node = IsaacVSLAMNode()

    try:
        rclpy.spin(vslam_node)
    except KeyboardInterrupt:
        pass
    finally:
        vslam_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Isaac ROS Stereo Vision

Stereo vision provides depth information by comparing images from two cameras displaced horizontally.

### Stereo DNN Pipeline

```python
# stereo_vision_pipeline.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo
from stereo_msgs.msg import DisparityImage
from sensor_msgs.msg import PointCloud2, PointField
import cv2
import numpy as np
from cv_bridge import CvBridge
import message_filters
from typing import List

class IsaacStereoVisionNode(Node):
    def __init__(self):
        super().__init__('isaac_stereo_vision_node')

        # Parameters
        self.declare_parameter('block_match_window', 15)
        self.declare_parameter('min_disparity', 0)
        self.declare_parameter('num_disparities', 64)
        self.declare_parameter('uniqueness_ratio', 15)
        self.declare_parameter('texture_threshold', 10)
        self.declare_parameter('speckle_window_size', 100)
        self.declare_parameter('speckle_range', 32)

        # Get parameters
        self.block_match_window = self.get_parameter('block_match_window').value
        self.min_disparity = self.get_parameter('min_disparity').value
        self.num_disparities = self.get_parameter('num_disparities').value
        self.uniqueness_ratio = self.get_parameter('uniqueness_ratio').value
        self.texture_threshold = self.get_parameter('texture_threshold').value
        self.speckle_window_size = self.get_parameter('speckle_window_size').value
        self.speckle_range = self.get_parameter('speckle_range').value

        # CV Bridge
        self.cv_bridge = CvBridge()

        # Stereo matcher
        self.stereo_matcher = cv2.StereoSGBM_create(
            minDisparity=self.min_disparity,
            numDisparities=self.num_disparities,
            blockSize=self.block_match_window,
            P1=8 * 3 * self.block_match_window ** 2,
            P2=32 * 3 * self.block_match_window ** 2,
            disp12MaxDiff=1,
            uniquenessRatio=self.uniqueness_ratio,
            speckleWindowSize=self.speckle_window_size,
            speckleRange=self.speckle_range,
            mode=cv2.STEREO_SGBM_MODE_SGBM_3WAY
        )

        # Camera parameters
        self.left_camera_matrix = None
        self.right_camera_matrix = None
        self.distortion_coeffs_left = None
        self.distortion_coeffs_right = None
        self.rotation_matrix = None
        self.translation_vector = None
        self.projection_matrix = None

        # Publishers
        self.disparity_pub = self.create_publisher(DisparityImage, '/stereo/disparity', 10)
        self.pointcloud_pub = self.create_publisher(PointCloud2, '/stereo/pointcloud', 10)

        # Subscribers with message filters
        self.left_sub = message_filters.Subscriber(self, Image, '/stereo/left/image_rect')
        self.right_sub = message_filters.Subscriber(self, Image, '/stereo/right/image_rect')
        self.left_info_sub = message_filters.Subscriber(self, CameraInfo, '/stereo/left/camera_info')
        self.right_info_sub = message_filters.Subscriber(self, CameraInfo, '/stereo/right/camera_info')

        # Synchronize stereo images and camera info
        self.ts = message_filters.ApproximateTimeSynchronizer(
            [self.left_sub, self.right_sub, self.left_info_sub, self.right_info_sub],
            queue_size=10,
            slop=0.1
        )
        self.ts.registerCallback(self.stereo_callback)

        # Processing state
        self.camera_params_set = False

    def stereo_callback(self, left_msg, right_msg, left_info_msg, right_info_msg):
        """Process synchronized stereo images and camera info"""
        try:
            # Convert ROS images to OpenCV
            left_cv = self.cv_bridge.imgmsg_to_cv2(left_msg, desired_encoding='mono8')
            right_cv = self.cv_bridge.imgmsg_to_cv2(right_msg, desired_encoding='mono8')

            # Update camera parameters if not set
            if not self.camera_params_set:
                self.update_camera_params(left_info_msg, right_info_msg)
                self.camera_params_set = True

            # Compute disparity
            disparity = self.compute_disparity(left_cv, right_cv)

            # Publish disparity image
            self.publish_disparity(left_msg.header, disparity)

            # Generate point cloud from disparity
            pointcloud = self.generate_pointcloud(disparity, left_cv)
            self.publish_pointcloud(left_msg.header, pointcloud)

        except Exception as e:
            self.get_logger().error(f"Error in stereo processing: {e}")

    def update_camera_params(self, left_info, right_info):
        """Update camera parameters from camera info messages"""
        self.left_camera_matrix = np.array(left_info.k).reshape(3, 3)
        self.right_camera_matrix = np.array(right_info.k).reshape(3, 3)
        self.distortion_coeffs_left = np.array(left_info.d)
        self.distortion_coeffs_right = np.array(right_info.d)

        # Extract rotation and translation from stereo calibration
        # These would typically come from stereo calibration
        self.rotation_matrix = np.eye(3)  # Placeholder - should come from calibration
        self.translation_vector = np.array([-0.1, 0, 0])  # 10cm baseline

        # Compute projection matrix for 3D reconstruction
        self.projection_matrix = np.hstack((self.left_camera_matrix, np.zeros((3, 1))))

    def compute_disparity(self, left_image, right_image):
        """Compute disparity map using SGBM"""
        # Compute disparity
        disparity = self.stereo_matcher.compute(left_image, right_image).astype(np.float32)

        # Normalize disparity for visualization
        disparity = disparity / 16.0  # SGBM returns 16x disparity values

        # Apply minimum threshold
        disparity[disparity < 0] = 0

        return disparity

    def generate_pointcloud(self, disparity, left_image):
        """Generate 3D point cloud from disparity map"""
        # Get Q matrix for reprojectImageTo3D
        # This is a simplified version - in practice, this comes from stereo calibration
        baseline = 0.1  # 10cm baseline (meters)
        focal_length = self.left_camera_matrix[0, 0]  # fx

        # Create Q matrix for 3D reconstruction
        Q = np.array([
            [1, 0, 0, -self.left_camera_matrix[0, 2]],  # cx
            [0, 1, 0, -self.left_camera_matrix[1, 2]],  # cy
            [0, 0, 0, focal_length],
            [0, 0, -1/baseline, 0]
        ])

        # Reproject disparity to 3D
        points_3d = cv2.reprojectImageTo3D(disparity, Q)

        # Create color array from left image
        if len(left_image.shape) == 2:  # Grayscale
            color = np.stack([left_image, left_image, left_image], axis=2)
        else:  # Color
            color = left_image

        # Combine 3D points and colors
        height, width = disparity.shape
        points = []
        colors = []

        # Sample points for efficiency (full point cloud would be too dense)
        step = 4  # Sample every 4th pixel
        for v in range(0, height, step):
            for u in range(0, width, step):
                if disparity[v, u] > 0:  # Valid disparity
                    pt_3d = points_3d[v, u]
                    if not np.isnan(pt_3d).any() and np.isfinite(pt_3d).all():
                        points.append(pt_3d)
                        colors.append(color[v, u] if len(color.shape) > 2 else [color[v, u]] * 3)

        return np.array(points), np.array(colors)

    def publish_disparity(self, header, disparity):
        """Publish disparity image message"""
        # Convert disparity to 8-bit for ROS message
        disp_8bit = ((disparity - disparity.min()) / (disparity.max() - disparity.min()) * 255).astype(np.uint8)

        # Create disparity message
        disp_msg = DisparityImage()
        disp_msg.header = header
        disp_msg.image = self.cv_bridge.cv2_to_imgmsg(disp_8bit, encoding='mono8')
        disp_msg.f = self.left_camera_matrix[0, 0]  # Focal length
        disp_msg.T = 0.1  # Baseline (meters)
        disp_msg.min_disparity = self.min_disparity
        disp_msg.max_disparity = self.min_disparity + self.num_disparities

        self.disparity_pub.publish(disp_msg)

    def publish_pointcloud(self, header, pointcloud_data):
        """Publish point cloud message"""
        points, colors = pointcloud_data

        if len(points) == 0:
            return

        # Create PointCloud2 message
        fields = [
            PointField(name='x', offset=0, datatype=PointField.FLOAT32, count=1),
            PointField(name='y', offset=4, datatype=PointField.FLOAT32, count=1),
            PointField(name='z', offset=8, datatype=PointField.FLOAT32, count=1),
            PointField(name='rgb', offset=12, datatype=PointField.UINT32, count=1)
        ]

        # Pack points and colors into binary format
        points_with_color = []
        for i in range(len(points)):
            x, y, z = points[i]
            r, g, b = colors[i][:3] if len(colors[i]) >= 3 else [255, 255, 255]

            # Pack RGB as single 32-bit value
            rgb = (int(r) << 16) | (int(g) << 8) | int(b)

            points_with_color.append([x, y, z, float(rgb)])

        # Create PointCloud2 message
        from sensor_msgs_py import point_cloud2
        pointcloud_msg = point_cloud2.create_cloud(header, fields, points_with_color)

        self.pointcloud_pub.publish(pointcloud_msg)

def main(args=None):
    rclpy.init(args=args)
    stereo_node = IsaacStereoVisionNode()

    try:
        rclpy.spin(stereo_node)
    except KeyboardInterrupt:
        pass
    finally:
        stereo_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Isaac ROS Navigation Integration

Navigation systems use perception data to plan and execute robot movement.

### Navigation Pipeline

```python
# navigation_pipeline.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan, PointCloud2, Image
from geometry_msgs.msg import PoseStamped, Twist, Point
from nav_msgs.msg import Odometry, Path
from visualization_msgs.msg import Marker, MarkerArray
from tf2_ros import TransformListener, Buffer
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.spatial.distance import cdist
import heapq
from typing import List, Tuple

class IsaacNavigationNode(Node):
    def __init__(self):
        super().__init__('isaac_navigation_node')

        # Parameters
        self.declare_parameter('max_speed', 1.0)
        self.declare_parameter('min_speed', 0.1)
        self.declare_parameter('max_angular_speed', 1.0)
        self.declare_parameter('min_distance_to_obstacle', 0.5)
        self.declare_parameter('path_planning_resolution', 0.1)
        self.declare_parameter('goal_tolerance', 0.2)

        self.max_speed = self.get_parameter('max_speed').value
        self.min_speed = self.get_parameter('min_speed').value
        self.max_angular_speed = self.get_parameter('max_angular_speed').value
        self.min_distance_to_obstacle = self.get_parameter('min_distance_to_obstacle').value
        self.path_planning_resolution = self.get_parameter('path_planning_resolution').value
        self.goal_tolerance = self.get_parameter('goal_tolerance').value

        # TF buffer and listener
        self.tf_buffer = Buffer()
        self.tf_listener = TransformListener(self.tf_buffer, self)

        # Current robot state
        self.current_pose = np.array([0.0, 0.0, 0.0])  # x, y, theta
        self.current_velocity = np.array([0.0, 0.0])  # linear, angular

        # Goal and path
        self.goal_pose = None
        self.current_path = []
        self.path_index = 0

        # Sensor data
        self.laser_scan = None
        self.pointcloud = None

        # Publishers
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.path_pub = self.create_publisher(Path, '/navigation/path', 10)
        self.goal_pub = self.create_publisher(Marker, '/navigation/goal', 10)
        self.robot_marker_pub = self.create_publisher(Marker, '/navigation/robot', 10)

        # Subscribers
        self.odom_sub = self.create_subscription(Odometry, '/odom', self.odom_callback, 10)
        self.scan_sub = self.create_subscription(LaserScan, '/scan', self.scan_callback, 10)
        self.goal_sub = self.create_subscription(PoseStamped, '/move_base_simple/goal', self.goal_callback, 10)

        # Timer for navigation control
        self.nav_timer = self.create_timer(0.1, self.navigation_callback)  # 10Hz

        # Initialize visualization
        self.initialize_markers()

    def odom_callback(self, msg):
        """Update robot pose from odometry"""
        # Extract position
        x = msg.pose.pose.position.x
        y = msg.pose.pose.position.y

        # Extract orientation (convert quaternion to euler)
        quat = msg.pose.pose.orientation
        siny_cosp = 2 * (quat.w * quat.z + quat.x * quat.y)
        cosy_cosp = 1 - 2 * (quat.y * quat.y + quat.z * quat.z)
        theta = np.arctan2(siny_cosp, cosy_cosp)

        self.current_pose = np.array([x, y, theta])

        # Extract velocities
        linear_vel = msg.twist.twist.linear.x  # Forward velocity
        angular_vel = msg.twist.twist.angular.z  # Angular velocity
        self.current_velocity = np.array([linear_vel, angular_vel])

    def scan_callback(self, msg):
        """Process laser scan data"""
        self.laser_scan = msg

    def goal_callback(self, msg):
        """Receive navigation goal"""
        self.goal_pose = np.array([
            msg.pose.position.x,
            msg.pose.position.y,
            0.0  # We'll compute orientation to goal
        ])

        # Plan path to goal
        self.plan_path()

        # Publish goal marker
        self.publish_goal_marker()

    def plan_path(self):
        """Plan path using A* algorithm"""
        if self.goal_pose is None:
            return

        # Simple A* path planning in 2D grid
        # In a real implementation, this would use a costmap and more sophisticated planning
        start = self.current_pose[:2]  # x, y
        goal = self.goal_pose[:2]      # x, y

        # Create a simple grid representation
        # In practice, this would come from a costmap
        grid_resolution = 0.1  # meters per cell
        grid_size = 50  # 5x5 meter area around robot

        # For simplicity, we'll create a direct path
        # In reality, A* would search through a grid considering obstacles
        path = self.compute_direct_path(start, goal)

        # Smooth the path
        smoothed_path = self.smooth_path(path)

        self.current_path = smoothed_path
        self.path_index = 0

        # Publish the path
        self.publish_path()

    def compute_direct_path(self, start: np.ndarray, goal: np.ndarray) -> List[np.ndarray]:
        """Compute a direct path from start to goal"""
        # Calculate distance and direction
        direction = goal - start
        distance = np.linalg.norm(direction)

        # Generate path points
        num_points = int(distance / self.path_planning_resolution) + 1
        path = []

        for i in range(num_points + 1):
            t = i / num_points if num_points > 0 else 0
            point = start + t * direction
            path.append(point)

        return path

    def smooth_path(self, path: List[np.ndarray]) -> List[np.ndarray]:
        """Smooth the path using simple interpolation"""
        if len(path) < 3:
            return path

        smoothed_path = [path[0]]  # Start with first point

        for i in range(1, len(path) - 1):
            # Simple smoothing by averaging with neighbors
            prev_point = path[i-1]
            curr_point = path[i]
            next_point = path[i+1]

            smoothed_point = 0.25 * prev_point + 0.5 * curr_point + 0.25 * next_point
            smoothed_path.append(smoothed_point)

        if len(path) > 1:
            smoothed_path.append(path[-1])  # End with last point

        return smoothed_path

    def navigation_callback(self):
        """Main navigation control loop"""
        if self.goal_pose is None or len(self.current_path) == 0:
            # Stop robot if no goal
            self.stop_robot()
            return

        # Check if we've reached the goal
        if self.has_reached_goal():
            self.stop_robot()
            self.get_logger().info("Reached goal!")
            return

        # Check for obstacles
        if self.detect_obstacles():
            self.stop_robot()
            self.get_logger().warn("Obstacle detected! Stopping robot.")
            return

        # Follow the path
        cmd_vel = self.follow_path()
        self.cmd_vel_pub.publish(cmd_vel)

        # Update visualization
        self.publish_robot_marker()

    def has_reached_goal(self) -> bool:
        """Check if robot has reached the goal"""
        if self.goal_pose is None:
            return False

        current_pos = self.current_pose[:2]
        goal_pos = self.goal_pose[:2]

        distance = np.linalg.norm(current_pos - goal_pos)
        return distance < self.goal_tolerance

    def detect_obstacles(self) -> bool:
        """Detect obstacles from laser scan"""
        if self.laser_scan is None:
            return False

        # Check if there are obstacles within minimum distance
        min_range = min(self.laser_scan.ranges) if self.laser_scan.ranges else float('inf')
        return min_range < self.min_distance_to_obstacle

    def follow_path(self) -> Twist:
        """Generate velocity commands to follow the path"""
        cmd_vel = Twist()

        if self.path_index >= len(self.current_path):
            return cmd_vel  # Stop if at end of path

        # Get current target point
        target_point = self.current_path[self.path_index]
        current_pos = self.current_pose[:2]

        # Calculate distance to target
        direction = target_point - current_pos
        distance_to_target = np.linalg.norm(direction)

        # If close to current target, move to next
        if distance_to_target < self.goal_tolerance:
            self.path_index += 1
            if self.path_index >= len(self.current_path):
                return cmd_vel  # Stop at goal

        # Recalculate direction to next target
        target_point = self.current_path[self.path_index]
        direction = target_point - current_pos
        distance_to_target = np.linalg.norm(direction)

        # Calculate desired heading
        desired_theta = np.arctan2(direction[1], direction[0])
        current_theta = self.current_pose[2]

        # Calculate angular error
        angle_error = desired_theta - current_theta
        # Normalize angle to [-π, π]
        while angle_error > np.pi:
            angle_error -= 2 * np.pi
        while angle_error < -np.pi:
            angle_error += 2 * np.pi

        # Set angular velocity based on angle error
        angular_vel = np.clip(angle_error * 1.0, -self.max_angular_speed, self.max_angular_speed)

        # Set linear velocity based on distance and angle error
        if abs(angle_error) < np.pi / 4:  # Only move forward if roughly aligned
            linear_vel = min(self.max_speed * 0.5, distance_to_target * 1.0)
        else:
            linear_vel = 0.0  # Stop if too misaligned

        cmd_vel.linear.x = linear_vel
        cmd_vel.angular.z = angular_vel

        return cmd_vel

    def stop_robot(self):
        """Stop the robot"""
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.0
        cmd_vel.angular.z = 0.0
        self.cmd_vel_pub.publish(cmd_vel)

    def initialize_markers(self):
        """Initialize visualization markers"""
        pass

    def publish_path(self):
        """Publish the planned path"""
        path_msg = Path()
        path_msg.header.stamp = self.get_clock().now().to_msg()
        path_msg.header.frame_id = "map"

        for point in self.current_path:
            pose_stamped = PoseStamped()
            pose_stamped.header.frame_id = "map"
            pose_stamped.pose.position.x = float(point[0])
            pose_stamped.pose.position.y = float(point[1])
            pose_stamped.pose.position.z = 0.0
            pose_stamped.pose.orientation.w = 1.0
            path_msg.poses.append(pose_stamped)

        self.path_pub.publish(path_msg)

    def publish_goal_marker(self):
        """Publish goal visualization marker"""
        marker = Marker()
        marker.header.stamp = self.get_clock().now().to_msg()
        marker.header.frame_id = "map"
        marker.ns = "navigation"
        marker.id = 0
        marker.type = Marker.SPHERE
        marker.action = Marker.ADD
        marker.pose.position.x = float(self.goal_pose[0])
        marker.pose.position.y = float(self.goal_pose[1])
        marker.pose.position.z = 0.0
        marker.pose.orientation.w = 1.0
        marker.scale.x = 0.3
        marker.scale.y = 0.3
        marker.scale.z = 0.3
        marker.color.r = 0.0
        marker.color.g = 1.0
        marker.color.b = 0.0
        marker.color.a = 1.0

        self.goal_pub.publish(marker)

    def publish_robot_marker(self):
        """Publish robot visualization marker"""
        marker = Marker()
        marker.header.stamp = self.get_clock().now().to_msg()
        marker.header.frame_id = "map"
        marker.ns = "navigation"
        marker.id = 1
        marker.type = Marker.ARROW
        marker.action = Marker.ADD
        marker.pose.position.x = float(self.current_pose[0])
        marker.pose.position.y = float(self.current_pose[1])
        marker.pose.position.z = 0.1
        marker.pose.orientation.w = np.cos(self.current_pose[2] / 2)
        marker.pose.orientation.z = np.sin(self.current_pose[2] / 2)
        marker.scale.x = 0.5
        marker.scale.y = 0.1
        marker.scale.z = 0.1
        marker.color.r = 1.0
        marker.color.g = 0.0
        marker.color.b = 0.0
        marker.color.a = 1.0

        self.robot_marker_pub.publish(marker)

def main(args=None):
    rclpy.init(args=args)
    nav_node = IsaacNavigationNode()

    try:
        rclpy.spin(nav_node)
    except KeyboardInterrupt:
        pass
    finally:
        nav_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Performance Optimization

Optimizing perception pipelines is crucial for real-time robotics applications:

### GPU-Accelerated Processing

```python
# gpu_optimized_perception.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image
from std_msgs.msg import Float32
import cv2
import numpy as np
from cv_bridge import CvBridge
import cupy as cp  # CUDA-accelerated NumPy
from numba import cuda
import time

class GPUPerceptionNode(Node):
    def __init__(self):
        super().__init__('gpu_perception_node')

        # Parameters
        self.declare_parameter('processing_rate', 30.0)
        self.processing_rate = self.get_parameter('processing_rate').value

        # CV Bridge
        self.cv_bridge = CvBridge()

        # Publishers
        self.processed_image_pub = self.create_publisher(Image, '/gpu_processed/image', 10)
        self.fps_pub = self.create_publisher(Float32, '/gpu_perception/fps', 10)

        # Subscribers
        self.image_sub = self.create_subscription(Image, '/camera/image_raw', self.image_callback, 10)

        # Performance tracking
        self.frame_count = 0
        self.start_time = time.time()

    def image_callback(self, msg):
        """Process image using GPU acceleration"""
        start_time = time.time()

        try:
            # Convert ROS image to OpenCV
            cv_image = self.cv_bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')

            # Transfer image to GPU
            gpu_image = cp.asarray(cv_image)

            # Perform GPU-accelerated operations
            processed_gpu = self.gpu_process_image(gpu_image)

            # Transfer back to CPU
            processed_image = cp.asnumpy(processed_gpu)

            # Publish processed image
            processed_msg = self.cv_bridge.cv2_to_imgmsg(processed_image, encoding='bgr8')
            processed_msg.header = msg.header
            self.processed_image_pub.publish(processed_msg)

            # Calculate and publish FPS
            self.frame_count += 1
            elapsed = time.time() - self.start_time
            if elapsed > 1.0:  # Update FPS every second
                fps = self.frame_count / elapsed
                fps_msg = Float32()
                fps_msg.data = float(fps)
                self.fps_pub.publish(fps_msg)

                # Reset counters
                self.frame_count = 0
                self.start_time = time.time()

        except Exception as e:
            self.get_logger().error(f"GPU processing error: {e}")

    def gpu_process_image(self, gpu_image):
        """Perform GPU-accelerated image processing"""
        # Example: GPU-accelerated Gaussian blur
        # In practice, this could be any compute-intensive operation
        kernel = cp.array([
            [1, 2, 1],
            [2, 4, 2],
            [1, 2, 1]
        ]) / 16.0

        # Apply convolution using GPU
        # This is a simplified example - in practice, use cupyx.scipy.ndimage or similar
        processed = cp.zeros_like(gpu_image)

        # For demonstration, just return the original image
        # Real GPU processing would involve actual compute kernels
        return gpu_image

def main(args=None):
    rclpy.init(args=args)
    gpu_node = GPUPerceptionNode()

    try:
        rclpy.spin(gpu_node)
    except KeyboardInterrupt:
        pass
    finally:
        gpu_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Hands-on Exercise: Complete Perception Pipeline

### Task: Implement an integrated perception system

Create a complete perception pipeline that:
1. Processes stereo vision data for depth estimation
2. Performs VSLAM for localization and mapping
3. Integrates with navigation for obstacle avoidance
4. Optimizes performance using GPU acceleration

### Implementation Steps:

1. **Setup Isaac ROS packages** for stereo and VSLAM
2. **Implement sensor fusion** between stereo and VSLAM
3. **Create navigation planner** using perception data
4. **Optimize with GPU acceleration** for real-time performance
5. **Test in Isaac Sim** environment

### Launch Configuration

```xml
<!-- perception_pipeline.launch.py -->
from launch import LaunchDescription
from launch_ros.actions import Node
from ament_index_python.packages import get_package_share_directory
import os

def generate_launch_description():
    return LaunchDescription([
        # VSLAM node
        Node(
            package='your_package',
            executable='vslam_pipeline',
            name='vslam_node',
            parameters=[
                {'publish_rate': 30.0},
                {'max_features': 1000},
                {'min_matches': 20}
            ],
            remappings=[
                ('/camera/image_raw', '/head_camera/image_rect_color'),
                ('/camera/camera_info', '/head_camera/camera_info')
            ]
        ),

        # Stereo vision node
        Node(
            package='your_package',
            executable='stereo_vision_pipeline',
            name='stereo_vision_node',
            parameters=[
                {'block_match_window': 15},
                {'num_disparities': 64}
            ],
            remappings=[
                ('/stereo/left/image_rect', '/left_camera/image_rect_color'),
                ('/stereo/right/image_rect', '/right_camera/image_rect_color')
            ]
        ),

        # Navigation node
        Node(
            package='your_package',
            executable='navigation_pipeline',
            name='navigation_node',
            parameters=[
                {'max_speed': 0.5},
                {'min_distance_to_obstacle': 0.5}
            ]
        )
    ])
```

### Testing Commands:

```bash
# Launch the complete perception pipeline
ros2 launch your_package perception_pipeline.launch.py

# Monitor perception outputs
ros2 topic echo /vslam/odometry
ros2 topic echo /stereo/disparity
ros2 topic echo /navigation/path

# Visualize in RViz
rviz2 -d config/perception_pipeline.rviz
```

## Summary

This chapter covered Isaac ROS perception pipelines including VSLAM, stereo vision, and navigation integration. You learned to implement GPU-accelerated perception systems that enable robots to understand their environment and navigate safely. The combination of Isaac ROS packages provides powerful tools for building sophisticated robotic perception systems.

## Next Steps

In the next chapter, we'll explore Nav2 path planning specifically adapted for bipedal humanoid robots, building upon the perception capabilities you've implemented here.