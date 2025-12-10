---
sidebar_position: 3
---

# Chapter 2: Unity Integration for High-Fidelity Robotics

## Overview

Unity provides high-fidelity rendering and realistic physics simulation capabilities that complement Gazebo's robotics-focused features. In this chapter, we'll explore how to integrate Unity with ROS 2 for enhanced visualization and human-robot interaction scenarios.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Set up Unity with the Unity Robotics Hub for ROS 2 integration
2. Create realistic humanoid robot models in Unity
3. Implement sensor simulation in Unity environments
4. Integrate Unity with ROS 2 using the ROS TCP Connector
5. Design human-robot interaction scenarios in Unity

## Unity Robotics Setup

Unity provides several tools for robotics integration through the Unity Robotics Hub, which includes packages for ROS communication, visualization, and simulation.

### Installing Unity Robotics Hub

1. **Install Unity Hub**: Download and install Unity Hub from unity.com
2. **Install Unity Editor**: Install Unity 2021.3 LTS or later
3. **Install Unity Robotics Hub**: Through Unity Package Manager, install:
   - ROS TCP Connector
   - Visualization Tools
   - Simulation Tools

### ROS TCP Connector

The ROS TCP Connector enables communication between Unity and ROS 2 nodes through TCP/IP.

```csharp
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
using RosMessageTypes.Sensor;
using RosMessageTypes.Std;

public class UnityRobotController : MonoBehaviour
{
    ROSConnection ros;
    string rosIP = "127.0.0.1"; // Default IP for local ROS
    int rosPort = 10000; // Default port for ROS TCP Connector

    void Start()
    {
        // Get the ROS connection static instance
        ros = ROSConnection.GetOrCreateInstance();
        ros.Initialize(rosIP, rosPort);
    }

    void Update()
    {
        // Example: Publish joint states
        if (Time.frameCount % 60 == 0) // Publish every 60 frames (approx. 1Hz if 60fps)
        {
            var jointState = new JointStateMsg();
            jointState.name = new string[] { "joint1", "joint2", "joint3" };
            jointState.position = new double[] {
                transform.localEulerAngles.x,
                transform.localEulerAngles.y,
                transform.localEulerAngles.z
            };

            ros.Publish("/unity_joint_states", jointState);
        }
    }
}
```

## Creating Humanoid Robot Models in Unity

Unity's 3D modeling capabilities allow for creating highly detailed humanoid robot models with realistic materials and textures.

### Basic Humanoid Robot Structure

```csharp
using UnityEngine;

public class HumanoidRobot : MonoBehaviour
{
    [Header("Body Parts")]
    public Transform head;
    public Transform torso;
    public Transform leftArm;
    public Transform rightArm;
    public Transform leftLeg;
    public Transform rightLeg;

    [Header("Joint Limits")]
    public float hipLimit = 45f;
    public float kneeLimit = 90f;
    public float ankleLimit = 30f;

    void Start()
    {
        SetupRobot();
    }

    void SetupRobot()
    {
        // Configure joint constraints and materials
        ConfigureJoints();
        ApplyMaterials();
    }

    void ConfigureJoints()
    {
        // Add joint constraints to limit movement
        ConfigurableJoint[] joints = GetComponentsInChildren<ConfigurableJoint>();
        foreach (ConfigurableJoint joint in joints)
        {
            SetupJointLimits(joint);
        }
    }

    void SetupJointLimits(ConfigurableJoint joint)
    {
        // Configure joint limits based on humanoid anatomy
        SoftJointLimit limit = new SoftJointLimit();
        limit.limit = hipLimit; // Example limit
        joint.linearLimit = limit;
    }

    void ApplyMaterials()
    {
        // Apply realistic materials to robot parts
        Renderer[] renderers = GetComponentsInChildren<Renderer>();
        foreach (Renderer renderer in renderers)
        {
            ApplyRobotMaterial(renderer);
        }
    }

    void ApplyRobotMaterial(Renderer renderer)
    {
        // Create or assign robot-appropriate materials
        Material robotMaterial = new Material(Shader.Find("Standard"));
        robotMaterial.color = Color.gray;
        renderer.material = robotMaterial;
    }
}
```

## Sensor Simulation in Unity

Unity can simulate various sensors including cameras, LiDAR, and IMUs for robotics applications.

### Camera Sensor Simulation

```csharp
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
using RosMessageTypes.Sensor;
using System.Collections;

public class UnityCameraSensor : MonoBehaviour
{
    ROSConnection ros;
    Camera cam;
    public string topicName = "/unity_camera/image_raw";
    public int imageWidth = 640;
    public int imageHeight = 480;

    RenderTexture renderTexture;
    Texture2D texture2D;

    void Start()
    {
        ros = ROSConnection.GetOrCreateInstance();
        cam = GetComponent<Camera>();

        // Create render texture for camera capture
        renderTexture = new RenderTexture(imageWidth, imageHeight, 24);
        cam.targetTexture = renderTexture;

        // Start capture coroutine
        StartCoroutine(CaptureAndPublish());
    }

    IEnumerator CaptureAndPublish()
    {
        while (true)
        {
            yield return new WaitForEndOfFrame();

            // Capture image from camera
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
            rosImage.step = (uint)(imageWidth * 3); // 3 bytes per pixel for RGB
            rosImage.data = imageBytes;

            ros.Publish(topicName, rosImage);

            yield return new WaitForSeconds(0.1f); // 10Hz capture rate
        }
    }
}
```

### LiDAR Simulation

```csharp
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
using RosMessageTypes.Sensor;

public class UnityLidarSensor : MonoBehaviour
{
    ROSConnection ros;
    public string topicName = "/unity_lidar/scan";
    public int rayCount = 360;
    public float scanRange = 10.0f;
    public float angleMin = -Mathf.PI;
    public float angleMax = Mathf.PI;
    public float angleIncrement = (2 * Mathf.PI) / 360;

    void Start()
    {
        ros = ROSConnection.GetOrCreateInstance();
        StartCoroutine(SimulateLidar());
    }

    System.Collections.IEnumerator SimulateLidar()
    {
        while (true)
        {
            LaserScanMsg scan = new LaserScanMsg();
            scan.header = new std_msgs.HeaderMsg();
            scan.header.stamp = new builtin_interfaces.TimeMsg();
            scan.header.frame_id = "unity_lidar_frame";
            scan.angle_min = angleMin;
            scan.angle_max = angleMax;
            scan.angle_increment = angleIncrement;
            scan.time_increment = 0;
            scan.scan_time = 0.1f; // 10Hz
            scan.range_min = 0.1f;
            scan.range_max = scanRange;

            // Perform raycasts to simulate LiDAR
            float[] ranges = new float[rayCount];
            for (int i = 0; i < rayCount; i++)
            {
                float angle = angleMin + i * angleIncrement;
                Vector3 direction = new Vector3(Mathf.Cos(angle), 0, Mathf.Sin(angle));

                RaycastHit hit;
                if (Physics.Raycast(transform.position, transform.TransformDirection(direction), out hit, scanRange))
                {
                    ranges[i] = hit.distance;
                }
                else
                {
                    ranges[i] = float.PositiveInfinity; // No obstacle detected
                }
            }

            scan.ranges = ranges;

            ros.Publish(topicName, scan);

            yield return new WaitForSeconds(0.1f); // 10Hz
        }
    }
}
```

## Human-Robot Interaction Scenarios

Unity's game engine capabilities make it ideal for creating interactive scenarios between humans and robots.

### Interactive Control Interface

```csharp
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
using RosMessageTypes.Geometry;

public class HumanRobotInterface : MonoBehaviour
{
    ROSConnection ros;
    public string commandTopic = "/unity_robot/cmd_vel";

    void Start()
    {
        ros = ROSConnection.GetOrCreateInstance();
    }

    void Update()
    {
        // Simple keyboard controls for demonstration
        if (Input.GetKeyDown(KeyCode.W))
        {
            SendVelocityCommand(1.0f, 0.0f, 0.0f); // Move forward
        }
        if (Input.GetKeyDown(KeyCode.S))
        {
            SendVelocityCommand(-1.0f, 0.0f, 0.0f); // Move backward
        }
        if (Input.GetKeyDown(KeyCode.A))
        {
            SendVelocityCommand(0.0f, 0.0f, 1.0f); // Rotate left
        }
        if (Input.GetKeyDown(KeyCode.D))
        {
            SendVelocityCommand(0.0f, 0.0f, -1.0f); // Rotate right
        }
    }

    void SendVelocityCommand(float linearX, float linearY, float angularZ)
    {
        TwistMsg cmd = new TwistMsg();
        cmd.linear = new geometry_msgs.Vector3Msg(linearX, linearY, 0.0f);
        cmd.angular = new geometry_msgs.Vector3Msg(0.0f, 0.0f, angularZ);

        ros.Publish(commandTopic, cmd);
    }

    // Method for receiving robot feedback
    public void OnRobotPositionReceived(Transform robotTransform, Vector3 position, Quaternion rotation)
    {
        robotTransform.position = position;
        robotTransform.rotation = rotation;
    }
}
```

## Integration with ROS 2

The integration between Unity and ROS 2 enables bidirectional communication for complex robotics applications.

### Complete Integration Example

```csharp
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
using RosMessageTypes.Sensor;
using RosMessageTypes.Geometry;
using RosMessageTypes.Std;

public class UnityROSIntegration : MonoBehaviour
{
    ROSConnection ros;

    [Header("Robot Configuration")]
    public string robotName = "unity_humanoid";
    public Transform robotRoot;

    [Header("Topics")]
    public string jointCommandTopic = "/unity_joint_commands";
    public string jointStateTopic = "/unity_joint_states";
    public string sensorTopic = "/unity_sensors";

    // Robot joint transforms
    private Transform[] jointTransforms;
    private string[] jointNames;

    void Start()
    {
        ros = ROSConnection.GetOrCreateInstance();
        InitializeRobot();
        SubscribeToTopics();
    }

    void InitializeRobot()
    {
        // Find all joint transforms in the robot hierarchy
        jointTransforms = robotRoot.GetComponentsInChildren<Transform>();
        jointNames = new string[jointTransforms.Length - 1]; // Exclude root

        for (int i = 1; i < jointTransforms.Length; i++)
        {
            jointNames[i-1] = jointTransforms[i].name;
        }
    }

    void SubscribeToTopics()
    {
        // Subscribe to joint commands from ROS
        ros.Subscribe<JointStateMsg>(jointCommandTopic, OnJointCommandReceived);
    }

    void OnJointCommandReceived(JointStateMsg jointState)
    {
        // Update robot joint positions based on ROS commands
        for (int i = 0; i < jointState.name.Length && i < jointTransforms.Length - 1; i++)
        {
            // Find the corresponding joint transform
            for (int j = 1; j < jointTransforms.Length; j++)
            {
                if (jointTransforms[j].name == jointState.name[i])
                {
                    // Apply the joint position (simplified - may need more complex mapping)
                    float angle = (float)jointState.position[i];
                    jointTransforms[j].localEulerAngles = new Vector3(angle, 0, 0);
                    break;
                }
            }
        }
    }

    void Update()
    {
        // Periodically publish joint states back to ROS
        if (Time.frameCount % 60 == 0) // Every 60 frames at 60fps = 1Hz
        {
            PublishJointStates();
        }
    }

    void PublishJointStates()
    {
        JointStateMsg jointState = new JointStateMsg();
        jointState.header = new std_msgs.HeaderMsg();
        jointState.header.stamp = new builtin_interfaces.TimeMsg();
        jointState.name = jointNames;

        // Get current joint positions
        double[] positions = new double[jointTransforms.Length - 1];
        for (int i = 1; i < jointTransforms.Length; i++)
        {
            positions[i-1] = jointTransforms[i].localEulerAngles.x; // Simplified
        }
        jointState.position = positions;

        ros.Publish(jointStateTopic, jointState);
    }
}
```

## Hands-on Exercise: Unity-ROS Integration

### Task: Create a Unity Scene with ROS Integration

Create a Unity scene that:
1. Contains a simple humanoid robot model
2. Connects to ROS 2 via TCP
3. Publishes camera images to ROS
4. Subscribes to joint commands from ROS
5. Visualizes the robot's state in Unity

### Implementation Steps:

1. **Create Robot Model**: Build a simple humanoid robot with 3-5 joints
2. **Setup ROS Connection**: Configure TCP connection to ROS 2
3. **Implement Publishers**: Add camera and joint state publishers
4. **Implement Subscribers**: Add joint command subscriber
5. **Test Integration**: Verify bidirectional communication

### Testing Commands:

```bash
# Publish joint commands to Unity robot
ros2 topic pub /unity_joint_commands sensor_msgs/JointState '{name: ["joint1", "joint2"], position: [0.5, -0.3]}'

# Listen to joint states from Unity
ros2 topic echo /unity_joint_states

# View camera images from Unity
ros2 run image_view image_view image:=/unity_camera/image_raw
```

## Summary

This chapter covered the integration of Unity with ROS 2 for high-fidelity robotics simulation. You learned how to set up the Unity Robotics Hub, create humanoid robot models, simulate sensors, and implement human-robot interaction scenarios. The combination of Unity's rendering capabilities with ROS 2's robotics framework provides powerful tools for developing and testing robotic systems.

## Next Steps

In the next chapter, we'll explore sensor simulation in more detail and learn how to create integrated simulation pipelines that work across both Gazebo and Unity environments.