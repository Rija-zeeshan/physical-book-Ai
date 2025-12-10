---
sidebar_position: 3
---

# Chapter 2: Advanced ROS 2 Concepts and Communication Patterns

## Overview

This chapter builds upon the foundational ROS 2 concepts introduced in Chapter 1, diving deeper into advanced communication patterns, parameter management, and lifecycle nodes. We'll explore how these concepts apply specifically to humanoid robotics applications.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Implement publisher-subscriber communication patterns for humanoid robot control
2. Use ROS 2 services and actions for complex robot behaviors
3. Manage parameters and configurations in ROS 2 systems
4. Understand lifecycle nodes and their role in robust robot systems

## Publisher-Subscriber Pattern in Robotics

The publisher-subscriber pattern is fundamental to ROS 2 communication. In humanoid robotics, this pattern is used extensively for sensor data distribution and actuator control commands.

### Example: Joint State Publisher

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
import math

class JointStatePublisher(Node):
    def __init__(self):
        super().__init__('joint_state_publisher')
        self.publisher_ = self.create_publisher(JointState, 'joint_states', 10)
        timer_period = 0.1  # 10Hz
        self.timer = self.create_timer(timer_period, self.timer_callback)
        self.joint_names = ['hip_joint', 'knee_joint', 'ankle_joint']
        self.i = 0

    def timer_callback(self):
        msg = JointState()
        msg.name = self.joint_names
        msg.position = [
            math.sin(self.i * 0.1),
            math.cos(self.i * 0.1),
            math.sin(self.i * 0.05)
        ]
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.header.frame_id = "base_link"
        self.publisher_.publish(msg)
        self.i += 1
```

## Services for Robot Control

Services provide request-response communication, ideal for operations that need immediate confirmation or results.

### Example: Robot Configuration Service

```python
import rclpy
from rclpy.node import Node
from example_interfaces.srv import SetBool

class RobotConfigService(Node):
    def __init__(self):
        super().__init__('robot_config_service')
        self.srv = self.create_service(
            SetBool,
            'set_robot_mode',
            self.set_robot_mode_callback
        )
        self.robot_mode = "idle"

    def set_robot_mode_callback(self, request, response):
        if request.data:
            self.robot_mode = "active"
            response.success = True
            response.message = "Robot set to active mode"
        else:
            self.robot_mode = "idle"
            response.success = True
            response.message = "Robot set to idle mode"

        self.get_logger().info(f'Service called: {response.message}')
        return response
```

## Actions for Long-Running Tasks

Actions are perfect for humanoid robot behaviors that take time to complete and need feedback, such as walking or manipulation tasks.

### Example: Navigation Action Server

```python
import rclpy
from rclpy.action import ActionServer
from rclpy.node import Node
from nav2_msgs.action import NavigateToPose
import time

class NavigationActionServer(Node):
    def __init__(self):
        super().__init__('navigation_action_server')
        self._action_server = ActionServer(
            self,
            NavigateToPose,
            'navigate_to_pose',
            self.execute_callback
        )

    def execute_callback(self, goal_handle):
        self.get_logger().info('Executing navigation goal...')

        # Simulate navigation progress
        feedback_msg = NavigateToPose.Feedback()
        for i in range(0, 101, 10):
            feedback_msg.feedback.current_pose = "Moving toward goal"
            goal_handle.publish_feedback(feedback_msg)
            time.sleep(0.5)  # Simulate movement

            if goal_handle.is_cancel_requested:
                goal_handle.canceled()
                self.get_logger().info('Goal canceled')
                return NavigateToPose.Result()

        goal_handle.succeed()
        result = NavigateToPose.Result()
        result.result = "Navigation completed successfully"
        return result
```

## Parameter Management

Parameters allow for runtime configuration of ROS 2 nodes, essential for tuning robot behaviors.

### Example: Parameter Declaration and Use

```python
import rclpy
from rclpy.node import Node

class RobotController(Node):
    def __init__(self):
        super().__init__('robot_controller')

        # Declare parameters with default values
        self.declare_parameter('max_velocity', 1.0)
        self.declare_parameter('acceleration_limit', 0.5)
        self.declare_parameter('control_frequency', 50)

        # Get parameter values
        self.max_velocity = self.get_parameter('max_velocity').value
        self.acceleration_limit = self.get_parameter('acceleration_limit').value
        self.control_frequency = self.get_parameter('control_frequency').value

        # Create timer with control frequency
        self.timer = self.create_timer(
            1.0/self.control_frequency,
            self.control_loop
        )

    def control_loop(self):
        # Control logic using parameters
        self.get_logger().info(f'Control loop running at {self.control_frequency}Hz')
```

## Lifecycle Nodes

Lifecycle nodes provide better state management and fault tolerance, crucial for humanoid robots operating in complex environments.

### Example: Lifecycle Node for Robot State Management

```python
import rclpy
from rclpy.lifecycle import LifecycleNode, TransitionCallbackReturn
from rclpy.lifecycle import LifecycleState

class RobotLifecycleNode(LifecycleNode):
    def __init__(self):
        super().__init__('robot_lifecycle_node')

    def on_configure(self, state: LifecycleState):
        self.get_logger().info('Configuring robot node')
        # Initialize resources
        return TransitionCallbackReturn.SUCCESS

    def on_activate(self, state: LifecycleState):
        self.get_logger().info('Activating robot node')
        # Activate components
        return TransitionCallbackReturn.SUCCESS

    def on_deactivate(self, state: LifecycleState):
        self.get_logger().info('Deactivating robot node')
        # Deactivate components safely
        return TransitionCallbackReturn.SUCCESS

    def on_cleanup(self, state: LifecycleState):
        self.get_logger().info('Cleaning up robot node')
        # Release resources
        return TransitionCallbackReturn.SUCCESS
```

## Hands-on Exercise: Implementing a Simple Robot Controller

### Task: Create a joint trajectory controller

Create a ROS 2 node that:
1. Subscribes to joint trajectory commands
2. Publishes current joint states
3. Uses parameters for control configuration
4. Implements proper error handling

### Solution Template:

```python
import rclpy
from rclpy.node import Node
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint
from sensor_msgs.msg import JointState
import time

class JointTrajectoryController(Node):
    def __init__(self):
        super().__init__('joint_trajectory_controller')

        # Declare parameters
        self.declare_parameter('control_frequency', 100)
        self.declare_parameter('max_velocity', 2.0)

        # Create subscribers and publishers
        self.trajectory_sub = self.create_subscription(
            JointTrajectory,
            'joint_trajectory_commands',
            self.trajectory_callback,
            10
        )

        self.state_pub = self.create_publisher(
            JointState,
            'current_joint_states',
            10
        )

        # Initialize joint states
        self.joint_names = ['joint1', 'joint2', 'joint3']
        self.current_positions = [0.0, 0.0, 0.0]

        # Control loop timer
        control_freq = self.get_parameter('control_frequency').value
        self.timer = self.create_timer(1.0/control_freq, self.control_loop)

    def trajectory_callback(self, msg):
        # Process trajectory commands
        self.get_logger().info(f'Received trajectory with {len(msg.points)} points')
        # Implementation for trajectory following would go here

    def control_loop(self):
        # Publish current joint states
        msg = JointState()
        msg.name = self.joint_names
        msg.position = self.current_positions
        msg.header.stamp = self.get_clock().now().to_msg()
        self.state_pub.publish(msg)

def main(args=None):
    rclpy.init(args=args)
    controller = JointTrajectoryController()
    rclpy.spin(controller)
    controller.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Summary

This chapter explored advanced ROS 2 concepts essential for humanoid robotics applications. You learned about publisher-subscriber patterns for sensor and actuator communication, services for immediate responses, actions for long-running tasks, parameter management for runtime configuration, and lifecycle nodes for robust state management.

## Next Steps

In the next chapter, we'll focus on practical ROS 2 implementations specifically for humanoid robot control, including URDF models and simulation integration.