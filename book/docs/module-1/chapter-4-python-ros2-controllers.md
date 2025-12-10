---
sidebar_position: 4
---

# Chapter 4: Integrating Python Agents with ROS 2 Controllers

## Overview

This chapter covers how to integrate Python-based AI agents with ROS 2 controller systems for humanoid robots. We'll explore how to create Python nodes that can interface with ROS 2 control systems, manage robot joint positions, and coordinate complex multi-joint movements.

## Learning Objectives

By the end of this chapter, you will be able to:
- Create Python nodes that interface with ROS 2 controllers
- Implement agent-based control strategies for humanoid robots
- Coordinate multiple joint controllers for complex movements
- Handle real-time control requirements in Python
- Integrate AI decision-making with low-level robot control

## 4.1 Introduction to ROS 2 Control Architecture

ROS 2 Control is a real-time capable hardware interface and controller framework that allows for the implementation of robot controllers. The architecture consists of:

- **Hardware Interface**: Abstraction layer between the controller manager and the physical robot hardware
- **Controller Manager**: Manages the lifecycle of controllers and handles resource management
- **Controllers**: Implement the control algorithms that process commands and send them to the hardware
- **Robot State Publisher**: Publishes the robot's state to TF and joint state topics

### Key Components

```python
# Example of a basic controller interface
import rclpy
from rclpy.node import Node
from controller_manager_msgs.srv import SwitchController

class AgentControllerInterface(Node):
    def __init__(self):
        super().__init__('agent_controller_interface')
        self.controller_client = self.create_client(
            SwitchController,
            '/controller_manager/switch_controller'
        )
```

## 4.2 Python Agent Integration Patterns

When integrating AI agents with ROS 2 controllers, several patterns emerge:

### 4.2.1 High-Level Planning with Low-Level Execution

The AI agent makes high-level decisions while ROS 2 controllers handle low-level execution:

```python
class PlanningAgent(Node):
    def __init__(self):
        super().__init__('planning_agent')
        # Action clients for high-level tasks
        self.move_group_client = ActionClient(self, MoveGroupAction, '/move_group')

    def plan_to_pose(self, target_pose):
        # AI agent generates plan
        plan = self.generate_plan(target_pose)
        # Execute through ROS 2 controllers
        self.execute_plan(plan)
```

### 4.2.2 Reactive Control Integration

For real-time reactive behaviors, agents can interface directly with controllers:

```python
class ReactiveAgent(Node):
    def __init__(self):
        super().__init__('reactive_agent')
        # Subscriptions to sensor data
        self.joint_state_sub = self.create_subscription(
            JointState,
            '/joint_states',
            self.joint_state_callback,
            10
        )
        # Publishers to command topics
        self.joint_cmd_pub = self.create_publisher(
            JointTrajectory,
            '/joint_trajectory_controller/joint_trajectory',
            10
        )
```

## 4.3 Controller Management in Python

### 4.3.1 Loading and Starting Controllers

```python
class ControllerManager(Node):
    def __init__(self):
        super().__init__('controller_manager_agent')
        self.load_controller_client = self.create_client(
            LoadController,
            '/controller_manager/load_controller'
        )
        self.configure_controller_client = self.create_client(
            ConfigureController,
            '/controller_manager/configure_controller'
        )
        self.switch_controller_client = self.create_client(
            SwitchController,
            '/controller_manager/switch_controller'
        )

    def load_and_start_controller(self, controller_name):
        # Load controller
        load_request = LoadController.Request()
        load_request.controller_name = controller_name
        load_future = self.load_controller_client.call_async(load_request)

        # Wait for load to complete and configure
        rclpy.spin_until_future_complete(self, load_future)

        # Configure controller
        configure_request = ConfigureController.Request()
        configure_request.controller_name = controller_name
        configure_future = self.configure_controller_client.call_async(configure_request)

        # Wait for configure to complete and start
        rclpy.spin_until_future_complete(self, configure_future)

        # Switch controller to active state
        switch_request = SwitchController.Request()
        switch_request.start_controllers = [controller_name]
        switch_request.strictness = SwitchController.Request.BEST_EFFORT
        switch_future = self.switch_controller_client.call_async(switch_request)

        rclpy.spin_until_future_complete(self, switch_future)
```

### 4.3.2 Joint Trajectory Control

For humanoid robots with multiple joints, trajectory control is essential:

```python
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint
from builtin_interfaces.msg import Duration

class TrajectoryAgent(Node):
    def __init__(self):
        super().__init__('trajectory_agent')
        self.trajectory_pub = self.create_publisher(
            JointTrajectory,
            '/joint_trajectory_controller/joint_trajectory',
            10
        )

    def send_joint_trajectory(self, joint_names, positions, velocities=None, time_from_start=5.0):
        trajectory_msg = JointTrajectory()
        trajectory_msg.joint_names = joint_names

        point = JointTrajectoryPoint()
        point.positions = positions
        if velocities:
            point.velocities = velocities
        point.time_from_start = Duration(sec=int(time_from_start), nanosec=0)

        trajectory_msg.points = [point]
        self.trajectory_pub.publish(trajectory_msg)
```

## 4.4 AI Agent Control Strategies

### 4.4.1 Behavior Trees for Control Sequences

Behavior trees provide a structured way to implement complex control sequences:

```python
import py_trees

class ControlBehaviorTree:
    def __init__(self):
        self.root = self.create_behavior_tree()

    def create_behavior_tree(self):
        # Root selector
        root = py_trees.composites.Selector(name="Control_Sequence")

        # Sequence for walking
        walk_sequence = py_trees.composites.Sequence(name="Walk_Sequence")
        walk_sequence.add_child(CheckBalance())
        walk_sequence.add_child(PlanStep())
        walk_sequence.add_child(ExecuteStep())

        # Sequence for grasping
        grasp_sequence = py_trees.composites.Sequence(name="Grasp_Sequence")
        grasp_sequence.add_child(DetectObject())
        grasp_sequence.add_child(PlanGrasp())
        grasp_sequence.add_child(ExecuteGrasp())

        root.add_child(walk_sequence)
        root.add_child(grasp_sequence)

        return root
```

### 4.4.2 State Machines for Controller Selection

Finite state machines can be used to select appropriate controllers based on the current task:

```python
from enum import Enum

class ControlState(Enum):
    IDLE = 1
    WALKING = 2
    GRASPING = 3
    MANIPULATING = 4

class StateController(Node):
    def __init__(self):
        super().__init__('state_controller')
        self.current_state = ControlState.IDLE
        self.controller_map = {
            ControlState.WALKING: 'walking_controller',
            ControlState.GRASPING: 'gripper_controller',
            ControlState.MANIPULATING: 'arm_controller'
        }

    def transition_to_state(self, new_state):
        if new_state != self.current_state:
            # Stop current controller
            self.stop_controller(self.controller_map.get(self.current_state))
            # Start new controller
            self.start_controller(self.controller_map.get(new_state))
            self.current_state = new_state
```

## 4.5 Real-Time Considerations

When integrating Python agents with ROS 2 controllers, real-time performance is critical:

### 4.5.1 Timing and Synchronization

```python
import time
from threading import Thread

class RealTimeAgent(Node):
    def __init__(self):
        super().__init__('realtime_agent')
        # Use wall timer for precise timing
        self.control_timer = self.create_timer(
            0.01,  # 10ms control loop
            self.control_callback
        )

    def control_callback(self):
        start_time = time.time()

        # Agent decision making
        control_action = self.agent_policy()

        # Send to controller
        self.publish_control_command(control_action)

        # Monitor execution time
        execution_time = time.time() - start_time
        if execution_time > 0.008:  # 8ms threshold
            self.get_logger().warn(f'Control loop exceeded timing: {execution_time:.3f}s')
```

### 4.5.2 Asynchronous Processing

For complex AI computations that might exceed real-time constraints:

```python
import asyncio
from concurrent.futures import ThreadPoolExecutor

class AsyncAgent(Node):
    def __init__(self):
        super().__init__('async_agent')
        self.executor = ThreadPoolExecutor(max_workers=2)
        self.loop = asyncio.new_event_loop()

    def async_control_step(self):
        # Run heavy AI computation in background
        future = self.executor.submit(self.heavy_computation)

        # Continue with immediate control actions
        self.immediate_control()

        # Get result when ready (with timeout)
        try:
            result = future.result(timeout=0.01)  # 10ms timeout
            self.process_ai_result(result)
        except:
            self.get_logger().warn('AI computation timed out')
```

## 4.6 Safety and Error Handling

### 4.6.1 Controller Safety Checks

```python
class SafeAgent(Node):
    def __init__(self):
        super().__init__('safe_agent')
        self.safety_limits = {
            'position': (-3.14, 3.14),
            'velocity': (-5.0, 5.0),
            'effort': (-100.0, 100.0)
        }

    def validate_command(self, command):
        for i, pos in enumerate(command.positions):
            if not (self.safety_limits['position'][0] <= pos <= self.safety_limits['position'][1]):
                self.get_logger().error(f'Position limit violation for joint {i}: {pos}')
                return False
        return True

    def safe_command(self, command):
        if self.validate_command(command):
            self.command_publisher.publish(command)
        else:
            self.emergency_stop()
```

### 4.6.2 Controller Recovery

```python
class RecoveryAgent(Node):
    def __init__(self):
        super().__init__('recovery_agent')
        self.controller_state_sub = self.create_subscription(
            ControllerState,
            '/controller_manager/controller_state',
            self.controller_state_callback,
            10
        )
        self.recovery_attempts = 0
        self.max_recovery_attempts = 3

    def controller_state_callback(self, msg):
        if msg.state == 'INACTIVE' and self.current_task_active:
            self.recovery_attempts += 1
            if self.recovery_attempts <= self.max_recovery_attempts:
                self.attempt_controller_recovery()
            else:
                self.fallback_behavior()
```

## 4.7 Practical Example: Humanoid Walking Controller

Let's implement a complete example that integrates an AI agent with a humanoid walking controller:

```python
import rclpy
from rclpy.node import Node
from std_msgs.msg import Float64MultiArray
from sensor_msgs.msg import JointState
from geometry_msgs.msg import Twist
import numpy as np

class HumanoidWalkingAgent(Node):
    def __init__(self):
        super().__init__('humanoid_walking_agent')

        # Publishers for joint commands
        self.joint_cmd_pub = self.create_publisher(
            Float64MultiArray,
            '/position_commands',
            10
        )

        # Subscriptions for state feedback
        self.joint_state_sub = self.create_subscription(
            JointState,
            '/joint_states',
            self.joint_state_callback,
            10
        )

        # Command subscription for walk goals
        self.walk_cmd_sub = self.create_subscription(
            Twist,
            '/cmd_walk',
            self.walk_command_callback,
            10
        )

        # Control timer
        self.control_timer = self.create_timer(0.02, self.control_step)  # 50Hz

        # Internal state
        self.joint_positions = {}
        self.walk_command = Twist()
        self.gait_phase = 0.0

    def joint_state_callback(self, msg):
        for i, name in enumerate(msg.name):
            self.joint_positions[name] = msg.position[i]

    def walk_command_callback(self, msg):
        self.walk_command = msg

    def control_step(self):
        # Update gait phase based on walk command
        self.gait_phase += 0.02 * self.walk_command.linear.x  # Integrate velocity

        # Generate joint commands based on gait phase and AI policy
        joint_commands = self.generate_gait_commands(self.gait_phase)

        # Publish commands
        cmd_msg = Float64MultiArray()
        cmd_msg.data = joint_commands
        self.joint_cmd_pub.publish(cmd_msg)

    def generate_gait_commands(self, phase):
        # Simplified gait generation - in practice, this would use
        # more sophisticated inverse kinematics and balance control
        joint_names = [
            'left_hip_joint', 'left_knee_joint', 'left_ankle_joint',
            'right_hip_joint', 'right_knee_joint', 'right_ankle_joint'
        ]

        commands = []
        for i, name in enumerate(joint_names):
            # Generate gait pattern based on phase
            if 'hip' in name:
                cmd = 0.1 * np.sin(phase + i * np.pi/3)
            elif 'knee' in name:
                cmd = 0.15 * np.sin(phase + i * np.pi/3 + np.pi/4)
            else:  # ankle
                cmd = 0.05 * np.sin(phase + i * np.pi/3 + np.pi/2)
            commands.append(cmd)

        return commands

def main(args=None):
    rclpy.init(args=args)
    agent = HumanoidWalkingAgent()
    rclpy.spin(agent)
    agent.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## 4.8 Integration Best Practices

### 4.8.1 Modular Design

Structure your agent-controller integration in a modular way:

- Separate perception, planning, and control components
- Use ROS 2 composition for performance-critical applications
- Implement proper error handling and fallback behaviors

### 4.8.2 Performance Optimization

- Use intra-process communication where possible
- Minimize Python object allocation in control loops
- Consider using Cython or C++ for performance-critical components

### 4.8.3 Testing and Validation

- Implement unit tests for individual components
- Use Gazebo simulation for integration testing
- Validate timing constraints and real-time performance

## Summary

This chapter has covered the essential concepts for integrating Python-based AI agents with ROS 2 controllers in humanoid robotics applications. Key takeaways include:

1. Understanding the ROS 2 control architecture and its components
2. Implementing proper controller management and lifecycle handling
3. Designing agent-control integration patterns that balance intelligence with real-time performance
4. Addressing safety and error handling requirements
5. Following best practices for modular design and performance optimization

The integration of AI agents with ROS 2 controllers enables sophisticated humanoid robot behaviors that combine high-level decision making with precise low-level control, forming the foundation for autonomous humanoid robotics systems.