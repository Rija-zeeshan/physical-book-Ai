---
sidebar_position: 4
---

# Chapter 3: Practical ROS 2 Implementation for Humanoid Robots

## Overview

This chapter focuses on practical implementation of ROS 2 concepts specifically for humanoid robot applications. You'll learn how to create URDF models, implement robot controllers, and integrate with simulation environments.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Create and visualize URDF models for humanoid robots
2. Implement ROS 2 controllers for humanoid robot joints
3. Integrate with Gazebo simulation for testing
4. Debug and troubleshoot ROS 2 humanoid robot systems

## URDF for Humanoid Robots

URDF (Unified Robot Description Format) is an XML format for representing robot models in ROS. For humanoid robots, URDF describes the physical structure, including links, joints, and inertial properties.

### Basic Humanoid URDF Structure

```xml
<?xml version="1.0"?>
<robot name="simple_humanoid">
  <!-- Base Link -->
  <link name="base_link">
    <visual>
      <geometry>
        <box size="0.2 0.1 0.1"/>
      </geometry>
      <material name="blue">
        <color rgba="0 0 1 1"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <box size="0.2 0.1 0.1"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="1.0"/>
      <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.01"/>
    </inertial>
  </link>

  <!-- Hip Joint and Link -->
  <joint name="hip_joint" type="revolute">
    <parent link="base_link"/>
    <child link="hip_link"/>
    <origin xyz="0 0 0.1" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
    <limit lower="-1.57" upper="1.57" effort="100" velocity="1"/>
  </joint>

  <link name="hip_link">
    <visual>
      <geometry>
        <box size="0.1 0.1 0.2"/>
      </geometry>
      <material name="red">
        <color rgba="1 0 0 1"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <box size="0.1 0.1 0.2"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="0.5"/>
      <inertia ixx="0.005" ixy="0" ixz="0" iyy="0.005" iyz="0" izz="0.005"/>
    </inertial>
  </link>
</robot>
```

### URDF Best Practices for Humanoid Robots

1. **Kinematic Chain Structure**: Organize links in proper parent-child relationships
2. **Joint Limits**: Define realistic joint limits based on human anatomy
3. **Inertial Properties**: Accurate mass and inertia values for stable simulation
4. **Collision Models**: Simplified collision geometry for performance
5. **Visual Models**: Detailed visual geometry for rendering

## ROS 2 Controllers for Humanoid Robots

ROS 2 controllers manage the hardware interfaces of humanoid robots. The ros2_control framework provides standardized interfaces.

### Example: Joint State Controller

```yaml
# controller_manager.yaml
controller_manager:
  ros__parameters:
    update_rate: 100  # Hz

    joint_state_controller:
      type: joint_state_controller/JointStateController

    left_leg_controller:
      type: position_controllers/JointGroupPositionController

    right_leg_controller:
      type: position_controllers/JointGroupPositionController
```

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
from std_msgs.msg import Float64MultiArray
import threading

class HumanoidController(Node):
    def __init__(self):
        super().__init__('humanoid_controller')

        # Publishers for joint commands
        self.left_leg_pub = self.create_publisher(
            Float64MultiArray,
            '/left_leg_controller/commands',
            10
        )

        self.right_leg_pub = self.create_publisher(
            Float64MultiArray,
            '/right_leg_controller/commands',
            10
        )

        # Subscriber for joint states
        self.joint_state_sub = self.create_subscription(
            JointState,
            'joint_states',
            self.joint_state_callback,
            10
        )

        # Timer for control loop
        self.control_timer = self.create_timer(0.01, self.control_loop)

        # Current joint states
        self.current_positions = {}

        # Target positions for walking pattern
        self.walk_pattern = [
            [0.0, 0.1, 0.0, -0.1, 0.0],  # Left leg positions
            [0.0, -0.1, 0.0, 0.1, 0.0]   # Right leg positions
        ]
        self.pattern_index = 0

    def joint_state_callback(self, msg):
        """Update current joint positions"""
        for i, name in enumerate(msg.name):
            if i < len(msg.position):
                self.current_positions[name] = msg.position[i]

    def control_loop(self):
        """Main control loop for humanoid walking"""
        # Create command messages
        left_cmd = Float64MultiArray()
        right_cmd = Float64MultiArray()

        # Set target positions based on walk pattern
        left_cmd.data = self.walk_pattern[0]
        right_cmd.data = self.walk_pattern[1]

        # Publish commands
        self.left_leg_pub.publish(left_cmd)
        self.right_leg_pub.publish(right_cmd)

        # Advance pattern index
        self.pattern_index = (self.pattern_index + 1) % len(self.walk_pattern[0])

def main(args=None):
    rclpy.init(args=args)
    controller = HumanoidController()

    try:
        rclpy.spin(controller)
    except KeyboardInterrupt:
        pass
    finally:
        controller.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Integration with Gazebo Simulation

Gazebo provides physics simulation for testing humanoid robot controllers before deployment on real hardware.

### Gazebo Plugin Configuration

```xml
<!-- In URDF file -->
<gazebo>
  <plugin name="gazebo_ros_control" filename="libgazebo_ros_control.so">
    <robotNamespace>/humanoid_robot</robotNamespace>
    <robotSimType>gazebo_ros_control/DefaultRobotHWSim</robotSimType>
  </plugin>
</gazebo>
```

### Launch File for Simulation

```python
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare

def generate_launch_description():
    # Launch configuration variables
    use_sim_time = LaunchConfiguration('use_sim_time')

    return LaunchDescription([
        # Declare launch arguments
        DeclareLaunchArgument(
            'use_sim_time',
            default_value='true',
            description='Use simulation (Gazebo) clock if true'
        ),

        # Launch Gazebo
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource([
                PathJoinSubstitution([
                    FindPackageShare('gazebo_ros'),
                    'launch',
                    'gazebo.launch.py'
                ])
            ])
        ),

        # Spawn robot in Gazebo
        Node(
            package='gazebo_ros',
            executable='spawn_entity.py',
            arguments=['-topic', 'robot_description', '-entity', 'humanoid_robot'],
            output='screen'
        )
    ])
```

## Debugging and Troubleshooting

### Common ROS 2 Issues in Humanoid Robotics

1. **TF Tree Issues**: Check that all frames are properly connected
2. **Timing Problems**: Ensure control loops run at appropriate frequencies
3. **Joint Limit Violations**: Monitor joint positions and velocities
4. **Communication Delays**: Check network configuration for distributed systems

### Debugging Tools

```bash
# Check ROS 2 graph
ros2 graph

# Monitor topics
ros2 topic echo /joint_states

# Check services
ros2 service list

# View TF tree
ros2 run tf2_tools view_frames
```

### Example: Diagnostic Node

```python
import rclpy
from rclpy.node import Node
from diagnostic_msgs.msg import DiagnosticArray, DiagnosticStatus
from sensor_msgs.msg import JointState
import threading

class RobotDiagnostics(Node):
    def __init__(self):
        super().__init__('robot_diagnostics')

        # Publishers and subscribers
        self.diag_pub = self.create_publisher(DiagnosticArray, '/diagnostics', 10)
        self.joint_sub = self.create_subscription(
            JointState, 'joint_states', self.joint_callback, 10
        )

        # Timer for diagnostics
        self.diag_timer = self.create_timer(1.0, self.publish_diagnostics)

        # Robot state tracking
        self.joint_states = {}
        self.last_update_time = self.get_clock().now()

    def joint_callback(self, msg):
        """Update joint state tracking"""
        for i, name in enumerate(msg.name):
            if i < len(msg.position):
                self.joint_states[name] = {
                    'position': msg.position[i],
                    'velocity': msg.velocity[i] if i < len(msg.velocity) else 0.0,
                    'effort': msg.effort[i] if i < len(msg.effort) else 0.0
                }
        self.last_update_time = self.get_clock().now()

    def publish_diagnostics(self):
        """Publish diagnostic information"""
        diag_array = DiagnosticArray()
        diag_array.header.stamp = self.get_clock().now().to_msg()

        # Check joint limits
        for joint_name, state in self.joint_states.items():
            status = DiagnosticStatus()
            status.name = f"Joint {joint_name}"
            status.hardware_id = joint_name

            # Check if joint is within normal operating range
            if abs(state['position']) > 3.0:  # Example limit
                status.level = DiagnosticStatus.WARN
                status.message = "Joint position near limit"
            elif abs(state['velocity']) > 5.0:  # Example velocity limit
                status.level = DiagnosticStatus.WARN
                status.message = "High joint velocity"
            else:
                status.level = DiagnosticStatus.OK
                status.message = "Normal operation"

            # Add key-value pairs for detailed info
            status.values = [
                {'key': 'Position', 'value': str(state['position'])},
                {'key': 'Velocity', 'value': str(state['velocity'])},
                {'key': 'Effort', 'value': str(state['effort'])}
            ]

            diag_array.status.append(status)

        self.diag_pub.publish(diag_array)

def main(args=None):
    rclpy.init(args=args)
    diagnostics = RobotDiagnostics()
    rclpy.spin(diagnostics)
    diagnostics.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Hands-on Exercise: Complete Humanoid Robot Setup

### Task: Create a complete humanoid robot simulation

Create a complete ROS 2 package that includes:
1. URDF model of a simple humanoid robot
2. ROS 2 controllers for joint management
3. Launch file for Gazebo simulation
4. Diagnostic node for monitoring

### Implementation Steps:

1. **Create the URDF file** with proper kinematic chain for humanoid
2. **Set up ros2_control configuration** for joint controllers
3. **Create launch files** for both simulation and real robot
4. **Implement diagnostic tools** for monitoring robot health

### Testing the Implementation

```bash
# Build the workspace
colcon build --packages-select humanoid_robot_description humanoid_robot_control

# Source the workspace
source install/setup.bash

# Launch simulation
ros2 launch humanoid_robot_description simulation.launch.py

# In another terminal, send joint commands
ros2 topic pub /left_leg_controller/commands std_msgs/Float64MultiArray '{data: [0.1, 0.2, 0.3]}'
```

## Summary

This chapter provided practical implementation details for ROS 2 in humanoid robotics applications. You learned how to create URDF models, implement controllers using ros2_control, integrate with Gazebo simulation, and use diagnostic tools for troubleshooting. These skills form the foundation for developing complex humanoid robot systems.

## Next Steps

In the next module, we'll explore digital twin technologies including Gazebo and Unity for creating comprehensive simulation environments for your humanoid robots.