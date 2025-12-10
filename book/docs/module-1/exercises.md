---
sidebar_position: 5
---

# Module 1 Exercises: ROS 2 for Humanoid Robotics

## Exercise 1: Basic ROS 2 Publisher-Subscriber

### Objective
Create a simple publisher-subscriber pair that simulates sensor data from a humanoid robot's joint encoders.

### Requirements
1. Create a publisher node that publishes joint position data at 10Hz
2. Create a subscriber node that receives the data and logs it to the console
3. Use a custom message type for the joint data
4. Include proper error handling and node lifecycle management

### Steps
1. Define a custom message file `JointData.msg` with fields for joint names and positions
2. Create the publisher node that simulates changing joint positions
3. Create the subscriber node that processes and logs the received data
4. Test the nodes using `ros2 run` and monitor the output

### Solution Code Structure
```python
# publisher_node.py
import rclpy
from rclpy.node import Node
# [Your implementation here]

# subscriber_node.py
import rclpy
from rclpy.node import Node
# [Your implementation here]
```

### Evaluation Criteria
- Nodes communicate successfully
- Proper message type definition
- Correct error handling
- Code follows ROS 2 best practices

---

## Exercise 2: Joint State Controller

### Objective
Implement a joint state controller that can command specific joint positions for a humanoid robot leg.

### Requirements
1. Create a service server that accepts joint position commands
2. Implement position control logic with smooth transitions
3. Add safety limits to prevent joint damage
4. Include feedback on command execution status

### Steps
1. Define a service interface for joint commands
2. Implement the service server with position control
3. Add joint limit checking and safety features
4. Test with various joint position requests

### Solution Code Structure
```python
# joint_controller.py
import rclpy
from rclpy.node import Node
# [Your implementation here]
```

### Evaluation Criteria
- Service responds correctly to requests
- Joint limits are enforced
- Smooth position transitions
- Proper error handling for invalid commands

---

## Exercise 3: URDF Humanoid Model

### Objective
Create a complete URDF model of a simplified humanoid robot with proper kinematic chains.

### Requirements
1. Model should include torso, head, arms, and legs
2. Use appropriate joint types (revolute for most joints)
3. Include proper inertial properties for stable simulation
4. Add visual and collision geometry

### Steps
1. Create the URDF file with proper XML structure
2. Define all links with visual and collision properties
3. Create joints connecting the links in proper kinematic chain
4. Validate the URDF using `check_urdf` tool

### Solution Structure
```xml
<!-- humanoid.urdf -->
<?xml version="1.0"?>
<robot name="simple_humanoid">
  <!-- [Your URDF implementation here] -->
</robot>
```

### Evaluation Criteria
- URDF validates without errors
- Proper kinematic structure
- Realistic joint limits
- Appropriate inertial properties

---

## Exercise 4: ROS 2 Action Server for Walking

### Objective
Create an action server that implements a simple walking behavior for a humanoid robot.

### Requirements
1. Action should accept a number of steps to take
2. Provide feedback on walking progress
3. Include result with final position and status
4. Handle preemption and cancellation requests

### Steps
1. Define the action interface with goal, feedback, and result
2. Implement the action server with walking simulation
3. Add feedback publishing during execution
4. Test with action client

### Solution Code Structure
```python
# walking_action_server.py
import rclpy
from rclpy.action import ActionServer
from rclpy.node import Node
# [Your implementation here]

# walking_action_client.py
import rclpy
from rclpy.action import ActionClient
from rclpy.node import Node
# [Your implementation here]
```

### Evaluation Criteria
- Action server handles all states correctly
- Feedback is published during execution
- Result is properly returned
- Preemption and cancellation work correctly

---

## Exercise 5: Parameter-Based Robot Configuration

### Objective
Create a ROS 2 node that uses parameters to configure robot behavior dynamically.

### Requirements
1. Node should have configurable control parameters (gains, limits, etc.)
2. Allow parameter updates during runtime
3. Validate parameter values for safety
4. Log parameter changes for debugging

### Steps
1. Declare parameters with appropriate default values
2. Implement parameter validation callbacks
3. Use parameters in control logic
4. Test parameter updates using `ros2 param` tools

### Solution Code Structure
```python
# parameter_robot.py
import rclpy
from rclpy.node import Node
# [Your implementation here]
```

### Evaluation Criteria
- Parameters are properly declared and validated
- Runtime updates work correctly
- Control logic uses parameters appropriately
- Parameter changes are logged

---

## Exercise 6: Comprehensive Humanoid Node

### Objective
Combine all learned concepts into a single comprehensive node that manages humanoid robot state.

### Requirements
1. Subscribe to sensor data (joint states, IMU, etc.)
2. Publish actuator commands
3. Provide services for high-level commands
4. Implement action for complex behaviors
5. Use parameters for configuration
6. Include diagnostic reporting

### Steps
1. Create the main node with all required interfaces
2. Implement state management logic
3. Add error handling and safety features
4. Test integration of all components

### Solution Code Structure
```python
# humanoid_robot_node.py
import rclpy
from rclpy.node import Node
from rclpy.action import ActionServer
# [Your comprehensive implementation here]
```

### Evaluation Criteria
- All interfaces work correctly together
- State management is robust
- Error handling covers edge cases
- Node follows ROS 2 best practices
- Proper resource management

---

## Solutions and Hints

### Exercise 1 Hints:
- Use `std_msgs.msg.Float64MultiArray` for joint data or create a custom message
- Use `rclpy.create_timer()` for periodic publishing
- Remember to call `rclpy.init()` and `rclpy.spin()`

### Exercise 2 Hints:
- Use `rclpy.node.Node.create_service()`
- Implement interpolation for smooth joint movement
- Check joint limits before sending commands

### Exercise 3 Hints:
- Use `<link>`, `<joint>`, and `<gazebo>` tags appropriately
- Define proper parent-child relationships in joints
- Use realistic mass and inertia values

### Exercise 4 Hints:
- Define action interface in `action/` directory
- Use `rclpy.action.ActionServer` for server
- Publish feedback using `goal_handle.publish_feedback()`

### Exercise 5 Hints:
- Use `node.declare_parameter()` for parameter declaration
- Implement `node.add_on_set_parameters_callback()` for validation
- Use `rclpy.parameter.Parameter` for parameter types

### Exercise 6 Hints:
- Start with basic functionality and add complexity gradually
- Use composition of smaller nodes if needed
- Implement proper lifecycle management
- Add comprehensive logging for debugging

---

## Learning Objectives Review

After completing these exercises, you should be able to:

1. **ROS 2 Fundamentals**: Create and manage ROS 2 nodes, topics, services, and actions
2. **Robot Modeling**: Define URDF models for humanoid robots with proper kinematics
3. **Control Systems**: Implement controllers for humanoid robot joints and behaviors
4. **Simulation Integration**: Connect ROS 2 nodes with Gazebo simulation
5. **Configuration Management**: Use parameters for runtime configuration
6. **Diagnostics**: Monitor and report robot state and health
7. **System Integration**: Combine multiple ROS 2 concepts in comprehensive applications

These exercises provide hands-on experience with the core concepts needed for humanoid robot development using ROS 2. Each exercise builds upon the previous ones, culminating in a comprehensive understanding of ROS 2 for humanoid robotics applications.