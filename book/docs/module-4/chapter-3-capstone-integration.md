---
sidebar_position: 4
---

# Chapter 3: Capstone System: Perception + Navigation + Manipulation

## Overview

This capstone chapter integrates all the components developed in previous modules to create complete autonomous humanoid systems. We'll build systems that execute complex voice → plan → navigate → detect → manipulate tasks, combining speech recognition, AI planning, navigation, perception, and manipulation in a unified framework.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Integrate voice command processing with cognitive planning and execution
2. Combine perception, navigation, and manipulation systems
3. Implement complete autonomous task execution pipelines
4. Create robust error handling and recovery mechanisms
5. Build end-to-end VLA systems for humanoid robot autonomy

## Capstone System Architecture

The complete VLA system integrates all previous components into a unified architecture:

### System Components

1. **Voice Command Interface**: Processes natural language voice commands
2. **Cognitive Planning**: Generates action sequences using LLMs
3. **Perception System**: Detects and identifies objects in the environment
4. **Navigation System**: Plans and executes movement to target locations
5. **Manipulation System**: Grasps and manipulates objects
6. **Execution Monitor**: Tracks task progress and handles failures
7. **Safety System**: Ensures safe operation throughout execution

### Complete System Flow

```python
# complete_vla_system.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Bool
from geometry_msgs.msg import PoseStamped, Point, Twist
from sensor_msgs.msg import Image, LaserScan, CameraInfo
from move_base_msgs.msg import MoveBaseActionGoal, MoveBaseActionResult
from action_msgs.msg import GoalStatus
from builtin_interfaces.msg import Time
import json
import time
import threading
from typing import Dict, Any, Optional, List
from enum import Enum

class VLAState(Enum):
    """States for the complete VLA system"""
    IDLE = "idle"
    LISTENING = "listening"
    PROCESSING = "processing"
    PLANNING = "planning"
    NAVIGATING = "navigating"
    PERCEIVING = "perceiving"
    MANIPULATING = "manipulating"
    EXECUTING = "executing"
    ERROR = "error"
    COMPLETED = "completed"

class VLAManager:
    """Manages the complete VLA system"""

    def __init__(self):
        self.current_state = VLAState.IDLE
        self.active_task = None
        self.current_plan = None
        self.robot_position = {'x': 0.0, 'y': 0.0, 'theta': 0.0}
        self.detected_objects = []
        self.execution_history = []
        self.state_lock = threading.Lock()

    def set_state(self, new_state: VLAState):
        """Safely update system state"""
        with self.state_lock:
            old_state = self.current_state
            self.current_state = new_state
            print(f"State changed: {old_state.value} → {new_state.value}")

    def get_state(self) -> VLAState:
        """Get current system state"""
        with self.state_lock:
            return self.current_state

    def process_voice_command(self, command: str) -> bool:
        """Process voice command and start execution"""
        with self.state_lock:
            if self.current_state != VLAState.IDLE:
                print(f"Cannot process command in state: {self.current_state.value}")
                return False

            self.set_state(VLAState.PROCESSING)
            self.active_task = command

        print(f"Processing command: {command}")
        return True

    def generate_plan(self, task_description: str) -> Optional[List[Dict[str, Any]]]:
        """Generate execution plan for the task (simplified)"""
        # In a real implementation, this would use the LLM planner
        # For this example, we'll create a simple plan based on keywords

        plan = []

        if 'cup' in task_description.lower():
            plan.extend([
                {
                    'action': 'navigate_to',
                    'target': 'kitchen',
                    'description': 'Navigate to kitchen to find cup'
                },
                {
                    'action': 'detect_object',
                    'object': 'cup',
                    'description': 'Detect cup in kitchen'
                },
                {
                    'action': 'pick_object',
                    'object': 'cup',
                    'description': 'Pick up the cup'
                },
                {
                    'action': 'navigate_to',
                    'target': 'user_location',
                    'description': 'Navigate back to user'
                },
                {
                    'action': 'place_object',
                    'description': 'Place cup near user'
                }
            ])
        elif 'book' in task_description.lower():
            plan.extend([
                {
                    'action': 'navigate_to',
                    'target': 'office',
                    'description': 'Navigate to office to find book'
                },
                {
                    'action': 'detect_object',
                    'object': 'book',
                    'description': 'Detect book in office'
                },
                {
                    'action': 'pick_object',
                    'object': 'book',
                    'description': 'Pick up the book'
                },
                {
                    'action': 'navigate_to',
                    'target': 'user_location',
                    'description': 'Navigate back to user'
                },
                {
                    'action': 'place_object',
                    'description': 'Place book near user'
                }
            ])
        else:
            # Default navigation plan
            plan.append({
                'action': 'navigate_to',
                'target': 'living_room',
                'description': 'Navigate to living room'
            })

        return plan

    def execute_plan(self, plan: List[Dict[str, Any]]) -> bool:
        """Execute the generated plan step by step"""
        success = True

        for i, action in enumerate(plan):
            print(f"Executing action {i+1}/{len(plan)}: {action['description']}")

            action_success = self.execute_single_action(action)
            if not action_success:
                print(f"Action failed: {action['description']}")
                success = False
                break

            # Add to execution history
            self.execution_history.append({
                'action': action,
                'success': action_success,
                'timestamp': time.time()
            })

        return success

    def execute_single_action(self, action: Dict[str, Any]) -> bool:
        """Execute a single action"""
        action_type = action['action']

        if action_type == 'navigate_to':
            return self.execute_navigation(action)
        elif action_type == 'detect_object':
            return self.execute_detection(action)
        elif action_type == 'pick_object':
            return self.execute_manipulation(action, 'pick')
        elif action_type == 'place_object':
            return self.execute_manipulation(action, 'place')
        else:
            print(f"Unknown action type: {action_type}")
            return False

    def execute_navigation(self, action: Dict[str, Any]) -> bool:
        """Execute navigation action"""
        self.set_state(VLAState.NAVIGATING)
        target = action.get('target', 'unknown')

        print(f"Navigating to {target}")
        # In a real implementation, this would send navigation goals to Nav2
        time.sleep(2)  # Simulate navigation time

        # Update robot position (simulated)
        if target == 'kitchen':
            self.robot_position = {'x': 2.0, 'y': 1.0, 'theta': 0.0}
        elif target == 'office':
            self.robot_position = {'x': -1.0, 'y': 3.0, 'theta': 1.57}
        elif target == 'user_location':
            self.robot_position = {'x': 0.0, 'y': 0.0, 'theta': 0.0}

        print(f"Reached {target} at position {self.robot_position}")
        return True

    def execute_detection(self, action: Dict[str, Any]) -> bool:
        """Execute object detection action"""
        self.set_state(VLAState.PERCEIVING)
        target_object = action.get('object', 'unknown')

        print(f"Detecting {target_object}")
        # In a real implementation, this would use computer vision
        time.sleep(1)  # Simulate detection time

        # Simulate detection result
        if target_object in ['cup', 'book']:
            self.detected_objects.append({
                'name': target_object,
                'position': {'x': self.robot_position['x'] + 0.5, 'y': self.robot_position['y']},
                'confidence': 0.9
            })
            print(f"Detected {target_object}")
            return True
        else:
            print(f"Could not detect {target_object}")
            return False

    def execute_manipulation(self, action: Dict[str, Any], manipulation_type: str) -> bool:
        """Execute manipulation action"""
        self.set_state(VLAState.MANIPULATING)

        if manipulation_type == 'pick':
            target_object = action.get('object', 'unknown')
            print(f"Picking up {target_object}")
        else:  # place
            print("Placing object")

        # In a real implementation, this would control robot manipulator
        time.sleep(2)  # Simulate manipulation time

        print(f"Manipulation completed: {manipulation_type}")
        return True


class CompleteVLANode(Node):
    def __init__(self):
        super().__init__('complete_vla_node')

        # Initialize VLA manager
        self.vla_manager = VLAManager()

        # Publishers
        self.status_pub = self.create_publisher(String, '/vla_system_status', 10)
        self.action_pub = self.create_publisher(String, '/vla_action', 10)
        self.navigation_pub = self.create_publisher(MoveBaseActionGoal, '/move_base/goal', 10)
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)

        # Subscribers
        self.voice_cmd_sub = self.create_subscription(
            String, '/voice_command', self.voice_command_callback, 10
        )
        self.ros_cmd_sub = self.create_subscription(
            String, '/vla_command', self.vla_command_callback, 10
        )
        self.odom_sub = self.create_subscription(
            String, '/robot_position', self.position_callback, 10
        )

        # Status timer
        self.status_timer = self.create_timer(0.5, self.publish_status)

        # Execution thread
        self.execution_thread = None
        self.execution_lock = threading.Lock()

        self.get_logger().info("Complete VLA System Node initialized")

    def voice_command_callback(self, msg):
        """Handle voice commands"""
        command = msg.data
        self.get_logger().info(f"Received voice command: {command}")

        # Process command in VLA manager
        success = self.vla_manager.process_voice_command(command)

        if success:
            # Generate plan in background thread
            self.execution_thread = threading.Thread(
                target=self.process_task,
                args=(command,),
                daemon=True
            )
            self.execution_thread.start()
        else:
            self.get_logger().error("Failed to process voice command")

    def vla_command_callback(self, msg):
        """Handle direct VLA commands"""
        try:
            command_data = json.loads(msg.data)
            command_type = command_data.get('type', '')

            if command_type == 'cancel':
                self.cancel_current_task()
            elif command_type == 'pause':
                self.pause_current_task()
            elif command_type == 'resume':
                self.resume_current_task()
        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in VLA command")

    def position_callback(self, msg):
        """Handle robot position updates"""
        try:
            pos_data = json.loads(msg.data)
            self.vla_manager.robot_position = pos_data
        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in position data")

    def process_task(self, task_description: str):
        """Process a complete task in background thread"""
        with self.execution_lock:
            # Generate plan
            self.vla_manager.set_state(VLAState.PLANNING)
            plan = self.vla_manager.generate_plan(task_description)

            if not plan:
                self.get_logger().error("Failed to generate plan")
                self.vla_manager.set_state(VLAState.ERROR)
                return

            # Execute plan
            success = self.vla_manager.execute_plan(plan)

            # Update final state
            if success:
                self.vla_manager.set_state(VLAState.COMPLETED)
                self.get_logger().info("Task completed successfully")
            else:
                self.vla_manager.set_state(VLAState.ERROR)
                self.get_logger().error("Task execution failed")

    def cancel_current_task(self):
        """Cancel the current task"""
        self.get_logger().info("Canceling current task")
        self.vla_manager.set_state(VLAState.IDLE)
        self.vla_manager.active_task = None
        self.vla_manager.current_plan = None

    def pause_current_task(self):
        """Pause the current task"""
        current_state = self.vla_manager.get_state()
        if current_state not in [VLAState.IDLE, VLAState.ERROR, VLAState.COMPLETED]:
            self.get_logger().info("Pausing current task")
            self.vla_manager.set_state(VLAState.IDLE)

    def resume_current_task(self):
        """Resume the current task"""
        self.get_logger().info("Resuming current task")
        # In a real implementation, this would resume from where it was paused

    def publish_status(self):
        """Publish system status"""
        status_msg = String()
        status_data = {
            'state': self.vla_manager.get_state().value,
            'active_task': self.vla_manager.active_task,
            'robot_position': self.vla_manager.robot_position,
            'detected_objects': self.vla_manager.detected_objects,
            'execution_history_count': len(self.vla_manager.execution_history)
        }
        status_msg.data = json.dumps(status_data, indent=2)
        self.status_pub.publish(status_msg)

def main(args=None):
    rclpy.init(args=args)
    node = CompleteVLANode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Integration of Perception, Navigation, and Manipulation

### Multi-Modal Integration System

```python
# multi_modal_integration.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, LaserScan, CameraInfo
from geometry_msgs.msg import PoseStamped, Point, Twist
from std_msgs.msg import String, Header
from visualization_msgs.msg import Marker, MarkerArray
from tf2_ros import TransformListener, Buffer
import cv2
import numpy as np
from cv_bridge import CvBridge
import message_filters
from typing import Dict, Any, Optional, List
import threading
import time

class MultiModalIntegrator:
    """Integrates perception, navigation, and manipulation systems"""

    def __init__(self):
        self.cv_bridge = CvBridge()

        # Perception data
        self.latest_image = None
        self.latest_depth = None
        self.detected_objects = []

        # Navigation data
        self.current_pose = {'x': 0.0, 'y': 0.0, 'theta': 0.0}
        self.navigation_goal = None

        # Manipulation data
        self.manipulation_targets = []
        self.gripper_status = 'open'  # open, closed, holding

        # Integration state
        self.integration_lock = threading.Lock()

    def process_perception_data(self, image_msg, camera_info_msg):
        """Process perception data from camera"""
        try:
            # Convert ROS image to OpenCV
            cv_image = self.cv_bridge.imgmsg_to_cv2(image_msg, desired_encoding='bgr8')

            # Detect objects in image
            detected_objects = self.detect_objects_in_image(cv_image)

            # Update internal state
            with self.integration_lock:
                self.latest_image = cv_image
                self.detected_objects = detected_objects

            return detected_objects

        except Exception as e:
            print(f"Error processing perception data: {e}")
            return []

    def detect_objects_in_image(self, image):
        """Detect objects in image using computer vision"""
        # For this example, we'll use a simple color-based detection
        # In practice, this would use deep learning models
        hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

        # Define color ranges for different objects
        color_ranges = {
            'red_cup': ([0, 50, 50], [10, 255, 255]),
            'blue_book': ([100, 50, 50], [130, 255, 255]),
            'green_bottle': ([40, 50, 50], [80, 255, 255])
        }

        detected_objects = []

        for obj_name, (lower, upper) in color_ranges.items():
            lower = np.array(lower)
            upper = np.array(upper)

            mask = cv2.inRange(hsv, lower, upper)
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

            for contour in contours:
                if cv2.contourArea(contour) > 500:  # Filter small contours
                    # Get bounding box
                    x, y, w, h = cv2.boundingRect(contour)

                    # Calculate center in image coordinates
                    center_x = x + w // 2
                    center_y = y + h // 2

                    # Estimate distance (simplified)
                    distance = 1.0  # Placeholder - would use depth camera in practice

                    detected_objects.append({
                        'name': obj_name,
                        'center': (center_x, center_y),
                        'bbox': (x, y, w, h),
                        'distance': distance,
                        'confidence': 0.8
                    })

        return detected_objects

    def integrate_with_navigation(self, detected_objects):
        """Integrate perception data with navigation system"""
        navigation_targets = []

        for obj in detected_objects:
            # Convert image coordinates to world coordinates
            # This would use camera calibration and robot pose
            world_coords = self.image_to_world_coordinates(
                obj['center'], obj['distance']
            )

            # Check if object is a valid navigation target
            if self.is_valid_navigation_target(obj['name']):
                navigation_targets.append({
                    'object_name': obj['name'],
                    'world_position': world_coords,
                    'image_position': obj['center'],
                    'distance': obj['distance'],
                    'confidence': obj['confidence']
                })

        return navigation_targets

    def image_to_world_coordinates(self, image_coords, distance):
        """Convert image coordinates to world coordinates"""
        # This is a simplified version
        # In practice, this would use camera calibration parameters
        # and robot pose to transform image coordinates to world coordinates

        img_x, img_y = image_coords
        img_width, img_height = 640, 480  # Assuming 640x480 image

        # Convert to normalized coordinates (-1 to 1)
        norm_x = (img_x - img_width / 2) / (img_width / 2)
        norm_y = (img_height / 2 - img_y) / (img_height / 2)

        # Convert to world coordinates using distance and robot pose
        # This is simplified - in practice, use proper geometric transformation
        world_x = self.current_pose['x'] + distance * np.cos(self.current_pose['theta'] + norm_x * 0.5)
        world_y = self.current_pose['y'] + distance * np.sin(self.current_pose['theta'] + norm_y * 0.5)

        return {'x': world_x, 'y': world_y}

    def is_valid_navigation_target(self, object_name):
        """Check if object is a valid navigation target"""
        valid_targets = ['red_cup', 'blue_book', 'green_bottle', 'chair', 'table']
        return object_name in valid_targets

    def plan_manipulation_sequence(self, target_object):
        """Plan manipulation sequence for target object"""
        # Calculate approach pose
        approach_pose = self.calculate_approach_pose(target_object)

        # Plan manipulation steps
        manipulation_plan = [
            {
                'action': 'navigate_to',
                'target_pose': approach_pose,
                'description': f'Navigate close to {target_object["name"]}'
            },
            {
                'action': 'align_with_object',
                'target_object': target_object,
                'description': 'Align gripper with target object'
            },
            {
                'action': 'grasp_object',
                'target_object': target_object,
                'description': f'Grasp the {target_object["name"]}'
            },
            {
                'action': 'lift_object',
                'height': 0.1,
                'description': 'Lift object to safe height'
            }
        ]

        return manipulation_plan

    def calculate_approach_pose(self, target_object):
        """Calculate safe approach pose for manipulation"""
        # Calculate approach position (slightly offset from object)
        obj_pos = target_object['world_position']

        # Approach from front of robot (relative to current orientation)
        approach_distance = 0.3  # 30cm from object
        approach_angle = self.current_pose['theta']  # Same angle as robot

        approach_x = obj_pos['x'] - approach_distance * np.cos(approach_angle)
        approach_y = obj_pos['y'] - approach_distance * np.sin(approach_angle)

        return {
            'x': approach_x,
            'y': approach_y,
            'theta': approach_angle
        }


class MultiModalIntegrationNode(Node):
    def __init__(self):
        super().__init__('multi_modal_integration_node')

        # Initialize integrator
        self.integrator = MultiModalIntegrator()

        # Publishers
        self.navigation_goals_pub = self.create_publisher(PoseStamped, '/move_base_simple/goal', 10)
        self.visualization_pub = self.create_publisher(MarkerArray, '/integration_visualization', 10)
        self.perception_results_pub = self.create_publisher(String, '/perception_results', 10)

        # Subscribers with synchronization
        self.image_sub = message_filters.Subscriber(self, Image, '/camera/image_raw')
        self.camera_info_sub = message_filters.Subscriber(self, CameraInfo, '/camera/camera_info')

        # Synchronize image and camera info
        self.ts = message_filters.ApproximateTimeSynchronizer(
            [self.image_sub, self.camera_info_sub],
            queue_size=10,
            slop=0.1
        )
        self.ts.registerCallback(self.synchronized_image_callback)

        # Additional subscribers
        self.odom_sub = self.create_subscription(
            String, '/robot_position', self.position_callback, 10
        )
        self.integration_cmd_sub = self.create_subscription(
            String, '/integration_command', self.integration_command_callback, 10
        )

        # TF listener for coordinate transformations
        self.tf_buffer = Buffer()
        self.tf_listener = TransformListener(self.tf_buffer, self)

        # Integration timer
        self.integration_timer = self.create_timer(0.5, self.integration_callback)

        # Visualization timer
        self.visualization_timer = self.create_timer(0.1, self.publish_visualization)

        self.get_logger().info("Multi-Modal Integration Node initialized")

    def synchronized_image_callback(self, image_msg, camera_info_msg):
        """Handle synchronized image and camera info"""
        # Process perception data
        detected_objects = self.integrator.process_perception_data(image_msg, camera_info_msg)

        if detected_objects:
            # Integrate with navigation
            navigation_targets = self.integrator.integrate_with_navigation(detected_objects)

            # Publish perception results
            results_msg = String()
            results_msg.data = json.dumps({
                'detected_objects': detected_objects,
                'navigation_targets': navigation_targets,
                'timestamp': time.time()
            })
            self.perception_results_pub.publish(results_msg)

            self.get_logger().info(f"Detected {len(detected_objects)} objects, {len(navigation_targets)} targets")

    def position_callback(self, msg):
        """Handle robot position updates"""
        try:
            pos_data = json.loads(msg.data)
            self.integrator.current_pose = pos_data
        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in position data")

    def integration_command_callback(self, msg):
        """Handle integration commands"""
        try:
            cmd_data = json.loads(msg.data)
            cmd_type = cmd_data.get('type', '')

            if cmd_type == 'process_perception':
                # Trigger immediate perception processing
                self.process_current_perception()
            elif cmd_type == 'generate_manipulation_plan':
                target_obj = cmd_data.get('target_object')
                if target_obj:
                    plan = self.integrator.plan_manipulation_sequence(target_obj)
                    # In practice, publish plan to manipulation system
                    self.get_logger().info(f"Generated manipulation plan for {target_obj['name']}")
        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in integration command")

    def process_current_perception(self):
        """Process current perception data"""
        # This would trigger processing of the latest available data
        pass

    def integration_callback(self):
        """Main integration callback"""
        # This callback runs periodically to maintain integration state
        # In a real system, this would handle coordination between subsystems
        pass

    def publish_visualization(self):
        """Publish visualization markers for detected objects"""
        marker_array = MarkerArray()

        # Create markers for detected objects
        for i, obj in enumerate(self.integrator.detected_objects):
            marker = Marker()
            marker.header = Header()
            marker.header.stamp = self.get_clock().now().to_msg()
            marker.header.frame_id = "map"

            marker.ns = "detected_objects"
            marker.id = i
            marker.type = Marker.SPHERE
            marker.action = Marker.ADD

            # Position based on estimated world coordinates
            world_pos = self.integrator.image_to_world_coordinates(
                obj['center'], obj['distance']
            )

            marker.pose.position.x = world_pos['x']
            marker.pose.position.y = world_pos['y']
            marker.pose.position.z = 0.5  # Height above ground
            marker.pose.orientation.w = 1.0

            marker.scale.x = 0.1
            marker.scale.y = 0.1
            marker.scale.z = 0.1

            # Color based on object type
            if 'cup' in obj['name']:
                marker.color.r = 1.0
                marker.color.g = 0.0
                marker.color.b = 0.0
            elif 'book' in obj['name']:
                marker.color.r = 0.0
                marker.color.g = 0.0
                marker.color.b = 1.0
            else:
                marker.color.r = 0.0
                marker.color.g = 1.0
                marker.color.b = 0.0

            marker.color.a = 0.8

            # Add text label
            text_marker = Marker()
            text_marker.header = marker.header
            text_marker.ns = "object_labels"
            text_marker.id = i + 1000
            text_marker.type = Marker.TEXT_VIEW_FACING
            text_marker.action = Marker.ADD
            text_marker.pose = marker.pose
            text_marker.pose.position.z += 0.2  # Above the object
            text_marker.text = f"{obj['name']}\n{obj['confidence']:.2f}"
            text_marker.scale.z = 0.1
            text_marker.color.r = 1.0
            text_marker.color.g = 1.0
            text_marker.color.b = 1.0
            text_marker.color.a = 1.0

            marker_array.markers.append(marker)
            marker_array.markers.append(text_marker)

        self.visualization_pub.publish(marker_array)

def main(args=None):
    rclpy.init(args=args)
    node = MultiModalIntegrationNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Error Handling and Recovery

### Robust Error Management System

```python
# error_handling_recovery.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Bool
from geometry_msgs.msg import Twist
from action_msgs.msg import GoalStatus
import json
import time
import threading
from typing import Dict, Any, Optional, List, Callable
from enum import Enum
import traceback

class ErrorType(Enum):
    """Types of errors that can occur"""
    SENSOR_FAILURE = "sensor_failure"
    NAVIGATION_FAILURE = "navigation_failure"
    MANIPULATION_FAILURE = "manipulation_failure"
    PERCEPTION_FAILURE = "perception_failure"
    COMMUNICATION_FAILURE = "communication_failure"
    PLANNING_FAILURE = "planning_failure"
    EXECUTION_FAILURE = "execution_failure"
    SAFETY_VIOLATION = "safety_violation"

class RecoveryStrategy(Enum):
    """Recovery strategies for different error types"""
    RETRY = "retry"
    SKIP = "skip"
    ABORT = "abort"
    FALLBACK = "fallback"
    MANUAL_INTERVENTION = "manual_intervention"
    REPLAN = "replan"

class ErrorHandler:
    """Manages error detection, classification, and recovery"""

    def __init__(self):
        self.error_history = []
        self.recovery_strategies = self.define_recovery_strategies()
        self.error_handlers = {}
        self.max_recovery_attempts = 3
        self.recovery_delay = 1.0  # seconds
        self.error_lock = threading.Lock()

    def define_recovery_strategies(self) -> Dict[ErrorType, RecoveryStrategy]:
        """Define default recovery strategies for each error type"""
        return {
            ErrorType.SENSOR_FAILURE: RecoveryStrategy.FALLBACK,
            ErrorType.NAVIGATION_FAILURE: RecoveryStrategy.REPLAN,
            ErrorType.MANIPULATION_FAILURE: RecoveryStrategy.SKIP,
            ErrorType.PERCEPTION_FAILURE: RecoveryStrategy.RETRY,
            ErrorType.COMMUNICATION_FAILURE: RecoveryStrategy.RETRY,
            ErrorType.PLANNING_FAILURE: RecoveryStrategy.REPLAN,
            ErrorType.EXECUTION_FAILURE: RecoveryStrategy.ABORT,
            ErrorType.SAFETY_VIOLATION: RecoveryStrategy.ABORT
        }

    def register_error_handler(self, error_type: ErrorType, handler_func: Callable):
        """Register a custom error handler for a specific error type"""
        self.error_handlers[error_type] = handler_func

    def handle_error(self, error_type: ErrorType, error_details: Dict[str, Any],
                     context: str = "") -> bool:
        """Handle an error and attempt recovery"""
        with self.error_lock:
            # Record error
            error_record = {
                'timestamp': time.time(),
                'error_type': error_type.value,
                'details': error_details,
                'context': context,
                'attempt': 1
            }
            self.error_history.append(error_record)

            self.get_logger().error(f"Error occurred: {error_type.value} - {error_details}")

            # Determine recovery strategy
            strategy = self.get_recovery_strategy(error_type, error_details)

            # Attempt recovery
            recovery_success = self.attempt_recovery(strategy, error_type, error_details, context)

            if recovery_success:
                self.get_logger().info(f"Recovery successful for {error_type.value}")
                return True
            else:
                self.get_logger().error(f"Recovery failed for {error_type.value}")
                return False

    def get_recovery_strategy(self, error_type: ErrorType, error_details: Dict[str, Any]) -> RecoveryStrategy:
        """Determine appropriate recovery strategy"""
        # Use custom handler if available
        if error_type in self.error_handlers:
            return self.error_handlers[error_type](error_details)

        # Use default strategy
        return self.recovery_strategies.get(error_type, RecoveryStrategy.ABORT)

    def attempt_recovery(self, strategy: RecoveryStrategy, error_type: ErrorType,
                        error_details: Dict[str, Any], context: str) -> bool:
        """Attempt to recover from error using specified strategy"""
        if strategy == RecoveryStrategy.RETRY:
            return self.retry_operation(error_details, context)
        elif strategy == RecoveryStrategy.SKIP:
            return self.skip_operation(error_details, context)
        elif strategy == RecoveryStrategy.ABORT:
            return self.abort_operation(error_details, context)
        elif strategy == RecoveryStrategy.FALLBACK:
            return self.fallback_operation(error_details, context)
        elif strategy == RecoveryStrategy.MANUAL_INTERVENTION:
            return self.request_manual_intervention(error_details, context)
        elif strategy == RecoveryStrategy.REPLAN:
            return self.replan_operation(error_details, context)
        else:
            return False

    def retry_operation(self, error_details: Dict[str, Any], context: str) -> bool:
        """Retry the failed operation"""
        retry_count = error_details.get('retry_count', 0)

        if retry_count >= self.max_recovery_attempts:
            self.get_logger().error("Max retry attempts exceeded")
            return False

        time.sleep(self.recovery_delay)

        # Update retry count
        error_details['retry_count'] = retry_count + 1

        self.get_logger().info(f"Retrying operation (attempt {retry_count + 1})")
        return True  # Indicate that retry is possible

    def skip_operation(self, error_details: Dict[str, Any], context: str) -> bool:
        """Skip the failed operation and continue"""
        self.get_logger().info("Skipping failed operation and continuing")
        return True

    def abort_operation(self, error_details: Dict[str, Any], context: str) -> bool:
        """Abort the current operation"""
        self.get_logger().info("Aborting operation due to unrecoverable error")
        return False

    def fallback_operation(self, error_details: Dict[str, Any], context: str) -> bool:
        """Use a fallback method to continue"""
        self.get_logger().info("Using fallback method")
        # In practice, this would switch to a backup system or simplified approach
        return True

    def request_manual_intervention(self, error_details: Dict[str, Any], context: str) -> bool:
        """Request manual intervention"""
        self.get_logger().info("Requesting manual intervention")
        # This would typically involve publishing a message to request human assistance
        return False

    def replan_operation(self, error_details: Dict[str, Any], context: str) -> bool:
        """Generate a new plan to work around the error"""
        self.get_logger().info("Replanning to work around error")
        # This would trigger the planning system to generate an alternative plan
        return True

    def get_error_summary(self) -> Dict[str, Any]:
        """Get summary of recent errors"""
        recent_errors = [e for e in self.error_history
                        if time.time() - e['timestamp'] < 300]  # Last 5 minutes

        error_summary = {
            'total_errors': len(recent_errors),
            'error_types': {},
            'recovery_success_rate': 0.0
        }

        for error in recent_errors:
            err_type = error['error_type']
            if err_type in error_summary['error_types']:
                error_summary['error_types'][err_type] += 1
            else:
                error_summary['error_types'][err_type] = 1

        return error_summary

    def get_logger(self):
        """Helper to access logger"""
        # This is a placeholder - in real implementation, this would be connected to a node
        import sys
        return type('Logger', (), {
            'info': lambda self, msg: print(f"INFO: {msg}", file=sys.stdout),
            'error': lambda self, msg: print(f"ERROR: {msg}", file=sys.stderr),
            'warn': lambda self, msg: print(f"WARN: {msg}", file=sys.stdout)
        })()


class ErrorHandlingNode(Node):
    def __init__(self):
        super().__init__('error_handling_node')

        # Initialize error handler
        self.error_handler = ErrorHandler()

        # Publishers
        self.error_status_pub = self.create_publisher(String, '/error_status', 10)
        self.emergency_stop_pub = self.create_publisher(Bool, '/emergency_stop', 10)
        self.recovery_status_pub = self.create_publisher(String, '/recovery_status', 10)

        # Subscribers
        self.error_report_sub = self.create_subscription(
            String, '/error_report', self.error_report_callback, 10
        )
        self.system_status_sub = self.create_subscription(
            String, '/system_status', self.system_status_callback, 10
        )

        # Error monitoring timer
        self.error_monitor_timer = self.create_timer(1.0, self.monitor_errors)

        # Emergency stop
        self.emergency_active = False

        self.get_logger().info("Error Handling Node initialized")

    def error_report_callback(self, msg):
        """Handle error reports from other nodes"""
        try:
            error_data = json.loads(msg.data)

            error_type_str = error_data.get('error_type', 'unknown')
            error_details = error_data.get('details', {})
            context = error_data.get('context', '')

            # Convert string to ErrorType enum
            try:
                error_type = ErrorType(error_type_str)
            except ValueError:
                self.get_logger().warn(f"Unknown error type: {error_type_str}")
                error_type = ErrorType.EXECUTION_FAILURE

            # Handle the error
            recovery_success = self.error_handler.handle_error(error_type, error_details, context)

            # Publish recovery status
            recovery_status = {
                'error_type': error_type_str,
                'recovery_success': recovery_success,
                'timestamp': time.time()
            }

            status_msg = String()
            status_msg.data = json.dumps(recovery_status, indent=2)
            self.recovery_status_pub.publish(status_msg)

        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in error report")
        except Exception as e:
            self.get_logger().error(f"Error processing error report: {e}")

    def system_status_callback(self, msg):
        """Monitor system status for potential errors"""
        try:
            status_data = json.loads(msg.data)

            # Check for system anomalies that might indicate errors
            if status_data.get('battery_level', 1.0) < 0.1:
                error_data = {
                    'error_type': ErrorType.EXECUTION_FAILURE.value,
                    'details': {'battery_level': status_data['battery_level']},
                    'context': 'Low battery detected'
                }

                error_msg = String()
                error_msg.data = json.dumps(error_data)
                self.error_report_sub  # This would trigger error handling

        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in system status")

    def monitor_errors(self):
        """Monitor error patterns and system health"""
        error_summary = self.error_handler.get_error_summary()

        # Check if error rate is too high
        if error_summary['total_errors'] > 10:  # Too many errors recently
            self.get_logger().warn("High error rate detected, system health may be compromised")

        # Publish error summary
        summary_msg = String()
        summary_msg.data = json.dumps(error_summary, indent=2)
        self.error_status_pub.publish(summary_msg)

    def emergency_stop(self):
        """Trigger emergency stop"""
        if not self.emergency_active:
            self.emergency_active = True

            stop_msg = Bool()
            stop_msg.data = True
            self.emergency_stop_pub.publish(stop_msg)

            self.get_logger().error("EMERGENCY STOP ACTIVATED")

def main(args=None):
    rclpy.init(args=args)
    node = ErrorHandlingNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Complete System Integration

### End-to-End VLA System

```python
# end_to_end_vla_system.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Bool
from geometry_msgs.msg import PoseStamped, Twist
from sensor_msgs.msg import Image, LaserScan
from action_msgs.msg import GoalStatus
import json
import time
import threading
from typing import Dict, Any, Optional
import subprocess
import signal

class EndToEndVLASystem:
    """Complete end-to-end VLA system manager"""

    def __init__(self):
        self.system_state = "idle"  # idle, listening, processing, executing, error
        self.active_task = None
        self.execution_plan = []
        self.current_step = 0
        self.system_components = {
            'voice': False,
            'planning': False,
            'perception': False,
            'navigation': False,
            'manipulation': False,
            'safety': False
        }
        self.component_lock = threading.Lock()
        self.shutdown_event = threading.Event()

    def start_system(self):
        """Start all system components"""
        print("Starting end-to-end VLA system...")

        # Initialize components (in practice, these would be ROS nodes)
        self.system_components['voice'] = True
        self.system_components['planning'] = True
        self.system_components['perception'] = True
        self.system_components['navigation'] = True
        self.system_components['manipulation'] = True
        self.system_components['safety'] = True

        print("All components initialized")

    def stop_system(self):
        """Stop all system components"""
        print("Stopping end-to-end VLA system...")
        self.shutdown_event.set()

        # Deinitialize components
        for component in self.system_components:
            self.system_components[component] = False

        print("All components stopped")

    def process_task(self, task_description: str):
        """Process a complete task from voice command to completion"""
        with self.component_lock:
            if not all(self.system_components.values()):
                print("System not fully initialized")
                return False

            self.system_state = "processing"
            self.active_task = task_description
            self.current_step = 0

        print(f"Processing task: {task_description}")

        # Step 1: Voice Command Processing
        voice_result = self.process_voice_command(task_description)
        if not voice_result:
            self.handle_error("Voice command processing failed")
            return False

        # Step 2: Cognitive Planning
        plan = self.generate_plan(task_description)
        if not plan:
            self.handle_error("Plan generation failed")
            return False

        self.execution_plan = plan

        # Step 3: Execute Plan
        execution_success = self.execute_plan(plan)
        if not execution_success:
            self.handle_error("Plan execution failed")
            return False

        # Step 4: Task Completion
        self.system_state = "idle"
        self.active_task = None
        self.execution_plan = []

        print("Task completed successfully")
        return True

    def process_voice_command(self, command: str) -> bool:
        """Process voice command and extract intent"""
        print(f"Processing voice command: {command}")

        # In practice, this would use Whisper or similar
        # For this example, we'll just return success
        time.sleep(0.5)  # Simulate processing time

        return True

    def generate_plan(self, task_description: str) -> Optional[list]:
        """Generate execution plan using LLM"""
        print(f"Generating plan for: {task_description}")

        # In practice, this would use the LLM planner
        # For this example, create a simple plan
        if "cup" in task_description.lower():
            plan = [
                {"action": "navigate_to", "target": "kitchen", "description": "Go to kitchen"},
                {"action": "detect_object", "object": "cup", "description": "Find the cup"},
                {"action": "pick_object", "object": "cup", "description": "Pick up the cup"},
                {"action": "navigate_to", "target": "living_room", "description": "Go to living room"},
                {"action": "place_object", "description": "Place the cup down"}
            ]
        elif "book" in task_description.lower():
            plan = [
                {"action": "navigate_to", "target": "office", "description": "Go to office"},
                {"action": "detect_object", "object": "book", "description": "Find the book"},
                {"action": "pick_object", "object": "book", "description": "Pick up the book"},
                {"action": "navigate_to", "target": "bedroom", "description": "Go to bedroom"},
                {"action": "place_object", "description": "Place the book down"}
            ]
        else:
            plan = [
                {"action": "navigate_to", "target": "random_location", "description": "Go somewhere"}
            ]

        time.sleep(1)  # Simulate planning time
        return plan

    def execute_plan(self, plan: list) -> bool:
        """Execute the generated plan step by step"""
        print(f"Executing plan with {len(plan)} steps")

        for i, step in enumerate(plan):
            print(f"Executing step {i+1}/{len(plan)}: {step['description']}")

            step_success = self.execute_step(step)
            if not step_success:
                print(f"Step {i+1} failed: {step['description']}")
                return False

            self.current_step = i + 1

        return True

    def execute_step(self, step: Dict[str, Any]) -> bool:
        """Execute a single step in the plan"""
        action_type = step['action']

        if action_type == 'navigate_to':
            return self.execute_navigation_step(step)
        elif action_type == 'detect_object':
            return self.execute_detection_step(step)
        elif action_type == 'pick_object':
            return self.execute_manipulation_step(step, 'pick')
        elif action_type == 'place_object':
            return self.execute_manipulation_step(step, 'place')
        else:
            print(f"Unknown action type: {action_type}")
            return False

    def execute_navigation_step(self, step: Dict[str, Any]) -> bool:
        """Execute navigation step"""
        target = step.get('target', 'unknown')
        print(f"Navigating to {target}")

        # Simulate navigation
        time.sleep(2)  # Simulate navigation time

        print(f"Reached {target}")
        return True

    def execute_detection_step(self, step: Dict[str, Any]) -> bool:
        """Execute object detection step"""
        target_object = step.get('object', 'unknown')
        print(f"Detecting {target_object}")

        # Simulate detection
        time.sleep(1)  # Simulate detection time

        print(f"Detected {target_object}")
        return True

    def execute_manipulation_step(self, step: Dict[str, Any], manipulation_type: str) -> bool:
        """Execute manipulation step"""
        if manipulation_type == 'pick':
            target_object = step.get('object', 'unknown')
            print(f"Picking up {target_object}")
        else:  # place
            print("Placing object")

        # Simulate manipulation
        time.sleep(2)  # Simulate manipulation time

        print(f"Manipulation completed: {manipulation_type}")
        return True

    def handle_error(self, error_message: str):
        """Handle system errors"""
        print(f"ERROR: {error_message}")
        self.system_state = "error"

        # In practice, this would trigger error recovery procedures
        # For this example, just log the error

    def get_system_status(self) -> Dict[str, Any]:
        """Get current system status"""
        return {
            'state': self.system_state,
            'active_task': self.active_task,
            'current_step': self.current_step,
            'total_steps': len(self.execution_plan),
            'components': self.system_components.copy(),
            'timestamp': time.time()
        }


class EndToEndVLANode(Node):
    def __init__(self):
        super().__init__('end_to_end_vla_node')

        # Initialize end-to-end system
        self.vla_system = EndToEndVLASystem()

        # Publishers
        self.system_status_pub = self.create_publisher(String, '/vla_system_status', 10)
        self.task_result_pub = self.create_publisher(String, '/task_result', 10)

        # Subscribers
        self.task_sub = self.create_subscription(
            String, '/high_level_task', self.task_callback, 10
        )
        self.system_cmd_sub = self.create_subscription(
            String, '/vla_system_command', self.system_command_callback, 10
        )

        # Status timer
        self.status_timer = self.create_timer(0.5, self.publish_status)

        # Start the system
        self.vla_system.start_system()

        self.get_logger().info("End-to-End VLA System Node initialized")

    def task_callback(self, msg):
        """Handle high-level tasks"""
        task_description = msg.data
        self.get_logger().info(f"Received task: {task_description}")

        # Process task in background thread to avoid blocking
        task_thread = threading.Thread(
            target=self.process_task,
            args=(task_description,),
            daemon=True
        )
        task_thread.start()

    def process_task(self, task_description: str):
        """Process task in background thread"""
        success = self.vla_system.process_task(task_description)

        # Publish task result
        result_msg = String()
        result_data = {
            'task': task_description,
            'success': success,
            'timestamp': time.time()
        }
        result_msg.data = json.dumps(result_data, indent=2)
        self.task_result_pub.publish(result_msg)

        if success:
            self.get_logger().info("Task completed successfully")
        else:
            self.get_logger().error("Task execution failed")

    def system_command_callback(self, msg):
        """Handle system commands"""
        try:
            cmd_data = json.loads(msg.data)
            cmd_type = cmd_data.get('type', '')

            if cmd_type == 'start':
                self.vla_system.start_system()
            elif cmd_type == 'stop':
                self.vla_system.stop_system()
            elif cmd_type == 'status':
                # Status is published by timer
                pass
            elif cmd_type == 'emergency_stop':
                self.emergency_stop()
        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in system command")

    def emergency_stop(self):
        """Handle emergency stop"""
        self.get_logger().error("EMERGENCY STOP RECEIVED")
        # In practice, this would immediately stop all robot motion
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.0
        cmd_vel.linear.y = 0.0
        cmd_vel.linear.z = 0.0
        cmd_vel.angular.x = 0.0
        cmd_vel.angular.y = 0.0
        cmd_vel.angular.z = 0.0

    def publish_status(self):
        """Publish system status"""
        status = self.vla_system.get_system_status()

        status_msg = String()
        status_msg.data = json.dumps(status, indent=2)
        self.system_status_pub.publish(status_msg)

    def destroy_node(self):
        """Clean up when node is destroyed"""
        self.vla_system.stop_system()
        super().destroy_node()

def main(args=None):
    rclpy.init(args=args)
    node = EndToEndVLANode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Hands-on Exercise: Complete VLA Capstone System

### Task: Implement a complete autonomous humanoid system

Create a complete system that:
1. Accepts voice commands and converts them to actions
2. Uses LLM to generate detailed execution plans
3. Integrates perception, navigation, and manipulation
4. Implements robust error handling and recovery
5. Executes complex voice → plan → navigate → detect → manipulate tasks

### Implementation Steps:

1. **Integrate voice processing** with the complete pipeline
2. **Connect LLM planning** to action execution
3. **Implement perception-navigation-manipulation loop**
4. **Add error handling** and recovery mechanisms
5. **Test complete end-to-end scenarios**

### Launch Configuration

```xml
<!-- complete_vla_system.launch.py -->
from launch import LaunchDescription
from launch_ros.actions import Node
from launch.actions import DeclareLaunchArgument, TimerAction
from launch.substitutions import LaunchConfiguration
from ament_index_python.packages import get_package_share_directory
import os

def generate_launch_description():
    openai_api_key = LaunchConfiguration('openai_api_key')

    return LaunchDescription([
        # Declare launch arguments
        DeclareLaunchArgument(
            'openai_api_key',
            default_value='',
            description='OpenAI API key for Whisper and LLM'
        ),

        # Voice processing node
        Node(
            package='your_package',
            executable='voice_to_action_node',
            name='voice_to_action_node',
            parameters=[
                {'command_timeout': 30.0},
                {'min_confidence': 0.7}
            ]
        ),

        # LLM planning node
        Node(
            package='your_package',
            executable='llm_planning_node',
            name='llm_planning_node',
            parameters=[
                {'openai_api_key': openai_api_key},
                {'llm_model': 'gpt-4'}
            ]
        ),

        # Perception system node
        Node(
            package='your_package',
            executable='multi_modal_integration_node',
            name='perception_node'
        ),

        # Navigation system node
        Node(
            package='nav2_bringup',
            executable='nav2',
            name='navigation_system',
            parameters=[
                os.path.join(get_package_share_directory('nav2_bringup'), 'params', 'nav2_params.yaml')
            ]
        ),

        # Manipulation system node
        Node(
            package='your_package',
            executable='manipulation_controller_node',
            name='manipulation_node'
        ),

        # Error handling node
        Node(
            package='your_package',
            executable='error_handling_node',
            name='error_handler_node'
        ),

        # Complete VLA system node
        Node(
            package='your_package',
            executable='end_to_end_vla_node',
            name='end_to_end_vla_node'
        ),

        # Safety system node
        Node(
            package='your_package',
            executable='safe_planning_node',
            name='safety_node'
        )
    ])
```

### Testing Commands:

```bash
# Launch the complete VLA system
ros2 launch your_package complete_vla_system.launch.py openai_api_key:=your_api_key_here

# Send voice commands through the system
ros2 topic pub /high_level_task std_msgs/String "data: 'Go to kitchen, find the red cup, pick it up, and bring it to me'"

# Monitor system status
ros2 topic echo /vla_system_status
ros2 topic echo /task_result
ros2 topic echo /error_status

# Test different scenarios
ros2 topic pub /high_level_task std_msgs/String "data: 'Navigate to office, detect the blue book, grasp it, and place it on the table'"
ros2 topic pub /high_level_task std_msgs/String "data: 'Go to living room and turn on the lamp'"
```

## Summary

This capstone chapter integrated all components from the previous modules into a complete Vision-Language-Action (VLA) system. You learned to build end-to-end autonomous humanoid systems that process voice commands, generate cognitive plans using LLMs, integrate perception with navigation and manipulation, implement robust error handling, and execute complex tasks. The complete VLA system demonstrates the full pipeline from natural language understanding to physical action execution.

## Next Steps

This completes Module 4 and the entire Physical AI & Humanoid Robotics book. You now have comprehensive knowledge of:
- ROS 2 fundamentals and humanoid robot control (Module 1)
- Digital twin technologies with Gazebo and Unity (Module 2)
- AI-powered perception and navigation with NVIDIA Isaac (Module 3)
- Vision-Language-Action systems with voice commands and LLM planning (Module 4)

You're now equipped to build sophisticated autonomous humanoid robotic systems that can understand natural language, perceive their environment, plan complex behaviors, and execute physical tasks safely and effectively.