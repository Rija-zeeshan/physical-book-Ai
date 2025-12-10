---
sidebar_position: 3
---

# Chapter 2: LLM Cognitive Planning for Robot Tasks

## Overview

This chapter focuses on implementing Large Language Model (LLM) cognitive planning systems that generate complex ROS 2 action sequences from high-level task descriptions. We'll explore how to use LLMs to decompose complex tasks into executable robot behaviors, creating intelligent planning capabilities for humanoid robots.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Integrate LLMs with robotic systems for cognitive planning
2. Decompose high-level tasks into executable action sequences
3. Implement planning validation and safety checks
4. Create hierarchical task planning systems
5. Handle dynamic replanning based on environmental changes

## LLM Planning Architecture

The LLM cognitive planning system consists of several key components:

### System Components

1. **Task Parser**: Interprets high-level task descriptions
2. **LLM Planner**: Generates action sequences using language models
3. **Action Validator**: Ensures generated actions are safe and feasible
4. **Plan Executor**: Executes action sequences on the robot
5. **Feedback Processor**: Updates plan based on execution results

### Planning Process Flow

```python
# llm_planning_system.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from geometry_msgs.msg import PoseStamped, Point
from action_msgs.msg import GoalStatus
from builtin_interfaces.msg import Time
import openai
import json
import re
import time
from typing import List, Dict, Any, Optional
from dataclasses import dataclass
from enum import Enum

class TaskType(Enum):
    NAVIGATION = "navigation"
    MANIPULATION = "manipulation"
    INSPECTION = "inspection"
    TRANSPORT = "transport"
    COMPOSITE = "composite"

@dataclass
class RobotAction:
    """Represents a single robot action"""
    action_type: str  # e.g., "move_to", "pick_object", "place_object"
    parameters: Dict[str, Any]
    description: str
    estimated_duration: float  # in seconds

@dataclass
class TaskPlan:
    """Represents a complete task plan"""
    task_id: str
    task_description: str
    task_type: TaskType
    actions: List[RobotAction]
    estimated_duration: float
    created_at: float

class LLMPlanner:
    """Generates robot action plans using LLMs"""

    def __init__(self, api_key: str, model: str = "gpt-4"):
        openai.api_key = api_key
        self.model = model

        # Available robot capabilities
        self.robot_capabilities = {
            "navigation": ["move_to", "navigate_around", "follow_path"],
            "manipulation": ["pick_object", "place_object", "grasp", "release"],
            "perception": ["detect_object", "identify_object", "measure_distance"],
            "communication": ["speak", "listen", "display_message"]
        }

        # Environment knowledge
        self.known_locations = [
            "kitchen", "bedroom", "living_room", "office",
            "dining_room", "bathroom", "hallway"
        ]
        self.known_objects = [
            "cup", "book", "phone", "bottle", "box",
            "chair", "table", "door", "window"
        ]

    def generate_plan(self, task_description: str, robot_state: Dict[str, Any]) -> Optional[TaskPlan]:
        """Generate a task plan for the given task description"""
        try:
            # Create prompt for LLM
            prompt = self.create_planning_prompt(task_description, robot_state)

            # Call LLM
            response = openai.ChatCompletion.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": self.get_system_prompt()},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=1000
            )

            # Parse response
            plan_data = self.parse_llm_response(response.choices[0].message.content)

            # Create task plan
            task_plan = self.create_task_plan(task_description, plan_data)

            return task_plan

        except Exception as e:
            print(f"Error generating plan: {e}")
            return None

    def create_planning_prompt(self, task_description: str, robot_state: Dict[str, Any]) -> str:
        """Create the prompt for LLM planning"""
        prompt = f"""
Task Description: {task_description}

Current Robot State:
- Position: {robot_state.get('position', 'unknown')}
- Battery Level: {robot_state.get('battery_level', 'unknown')}
- Available Tools: {robot_state.get('tools', 'unknown')}
- Known Locations: {', '.join(self.known_locations)}
- Known Objects: {', '.join(self.known_objects)}

Available Actions:
- Navigation: {', '.join(self.robot_capabilities['navigation'])}
- Manipulation: {', '.join(self.robot_capabilities['manipulation'])}
- Perception: {', '.join(self.robot_capabilities['perception'])}
- Communication: {', '.join(self.robot_capabilities['communication'])}

Generate a detailed action plan to complete the task. Return the plan as a JSON object with:
- task_type: The type of task (navigation, manipulation, inspection, transport, composite)
- actions: Array of actions with type, parameters, and description
- estimated_duration: Total estimated time in seconds

Each action should have:
- action_type: The specific action to perform
- parameters: Required parameters for the action
- description: Human-readable description of the action
"""
        return prompt

    def get_system_prompt(self) -> str:
        """Get the system prompt for the LLM"""
        return """
You are an AI assistant that generates detailed robot action plans.
Your plans should be:
1. Sequential: Actions should follow a logical order
2. Safe: Include safety checks and validations
3. Feasible: Only include actions the robot can actually perform
4. Detailed: Include specific parameters and locations
5. Robust: Account for potential failures and contingencies

Always return your response as valid JSON with the specified structure.
"""

    def parse_llm_response(self, response: str) -> Dict[str, Any]:
        """Parse the LLM response and extract plan data"""
        # Try to extract JSON from response
        json_match = re.search(r'\{.*\}', response, re.DOTALL)
        if json_match:
            json_str = json_match.group(0)
            try:
                return json.loads(json_str)
            except json.JSONDecodeError:
                pass

        # If no JSON found, try to parse as text
        # This is a fallback - in practice, ensure LLM returns proper JSON
        raise ValueError("Could not parse LLM response as JSON")

    def create_task_plan(self, task_description: str, plan_data: Dict[str, Any]) -> TaskPlan:
        """Create a TaskPlan object from LLM response data"""
        actions = []
        for action_data in plan_data.get('actions', []):
            action = RobotAction(
                action_type=action_data.get('action_type', ''),
                parameters=action_data.get('parameters', {}),
                description=action_data.get('description', ''),
                estimated_duration=action_data.get('estimated_duration', 5.0)
            )
            actions.append(action)

        task_type = TaskType(plan_data.get('task_type', 'composite'))

        return TaskPlan(
            task_id=f"plan_{int(time.time())}",
            task_description=task_description,
            task_type=task_type,
            actions=actions,
            estimated_duration=plan_data.get('estimated_duration', 0.0),
            created_at=time.time()
        )

class LLMPlanningNode(Node):
    def __init__(self):
        super().__init__('llm_planning_node')

        # Parameters
        self.declare_parameter('openai_api_key', '')
        self.declare_parameter('llm_model', 'gpt-4')
        self.declare_parameter('max_plan_duration', 300.0)  # 5 minutes

        api_key = self.get_parameter('openai_api_key').value
        model = self.get_parameter('llm_model').value
        self.max_plan_duration = self.get_parameter('max_plan_duration').value

        if not api_key:
            self.get_logger().error("OpenAI API key is required!")
            return

        # Initialize LLM planner
        self.llm_planner = LLMPlanner(api_key, model)

        # Publishers
        self.plan_pub = self.create_publisher(String, '/generated_plan', 10)
        self.action_pub = self.create_publisher(String, '/robot_action', 10)

        # Subscribers
        self.task_sub = self.create_subscription(
            String, '/high_level_task', self.task_callback, 10
        )

        # Internal state
        self.current_plan = None
        self.plan_execution_state = "idle"  # idle, executing, paused, failed

        self.get_logger().info("LLM Planning Node initialized")

    def task_callback(self, msg):
        """Handle high-level task requests"""
        task_description = msg.data
        self.get_logger().info(f"Received task: {task_description}")

        # Get current robot state (in practice, this would come from robot state publisher)
        robot_state = {
            'position': {'x': 0.0, 'y': 0.0, 'theta': 0.0},
            'battery_level': 0.8,
            'tools': ['gripper', 'camera'],
            'environment': 'indoor'
        }

        # Generate plan using LLM
        task_plan = self.llm_planner.generate_plan(task_description, robot_state)

        if task_plan:
            self.get_logger().info(f"Generated plan with {len(task_plan.actions)} actions")

            # Validate plan
            if self.validate_plan(task_plan):
                self.current_plan = task_plan
                self.execute_plan()
            else:
                self.get_logger().error("Generated plan failed validation")
        else:
            self.get_logger().error("Failed to generate plan for task")

    def validate_plan(self, plan: TaskPlan) -> bool:
        """Validate the generated plan"""
        # Check plan duration
        if plan.estimated_duration > self.max_plan_duration:
            self.get_logger().warn(f"Plan duration ({plan.estimated_duration}s) exceeds maximum ({self.max_plan_duration}s)")
            return False

        # Check for empty plan
        if not plan.actions:
            self.get_logger().warn("Plan has no actions")
            return False

        # Check for valid action types
        for action in plan.actions:
            if not action.action_type:
                self.get_logger().warn(f"Action has no type: {action}")
                return False

        return True

    def execute_plan(self):
        """Execute the current plan"""
        if not self.current_plan:
            return

        self.plan_execution_state = "executing"
        self.get_logger().info(f"Executing plan: {self.current_plan.task_description}")

        # Execute each action in sequence
        for i, action in enumerate(self.current_plan.actions):
            self.get_logger().info(f"Executing action {i+1}/{len(self.current_plan.actions)}: {action.description}")

            # Publish action for execution
            action_msg = String()
            action_msg.data = json.dumps({
                'action_type': action.action_type,
                'parameters': action.parameters,
                'plan_id': self.current_plan.task_id,
                'action_index': i
            })
            self.action_pub.publish(action_msg)

            # Wait for action completion (in practice, this would be more sophisticated)
            time.sleep(action.estimated_duration)

        self.plan_execution_state = "idle"
        self.current_plan = None

def main(args=None):
    rclpy.init(args=args)
    node = LLMPlanningNode()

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

## Hierarchical Task Planning

### Multi-level Planning System

```python
# hierarchical_planning.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from geometry_msgs.msg import Pose
import json
import time
from typing import List, Dict, Any, Optional
from enum import Enum

class PlanLevel(Enum):
    """Hierarchical plan levels"""
    TASK = "task"          # High-level task (e.g., "clean the kitchen")
    SUBTASK = "subtask"    # Subtask (e.g., "pick up cup", "move to sink")
    ACTION = "action"      # Basic action (e.g., "move_to_pose", "grasp_object")
    PRIMITIVE = "primitive" # Low-level primitive (e.g., "move_joint_1_to_45")

class PlanNode:
    """Represents a node in the hierarchical plan"""
    def __init__(self, level: PlanLevel, description: str, node_id: str = None):
        self.level = level
        self.description = description
        self.node_id = node_id or f"{level.value}_{int(time.time())}"
        self.children: List['PlanNode'] = []
        self.parent: Optional['PlanNode'] = None
        self.status = "pending"  # pending, executing, completed, failed
        self.start_time = None
        self.end_time = None
        self.parameters: Dict[str, Any] = {}

    def add_child(self, child: 'PlanNode'):
        """Add a child node to this node"""
        child.parent = self
        self.children.append(child)

    def get_duration(self) -> float:
        """Get the duration of this plan node"""
        if self.start_time and self.end_time:
            return self.end_time - self.start_time
        return 0.0

    def to_dict(self) -> Dict[str, Any]:
        """Convert plan node to dictionary for serialization"""
        return {
            'node_id': self.node_id,
            'level': self.level.value,
            'description': self.description,
            'status': self.status,
            'parameters': self.parameters,
            'children': [child.to_dict() for child in self.children]
        }

class HierarchicalPlanner:
    """Manages hierarchical task planning"""

    def __init__(self, llm_planner):
        self.llm_planner = llm_planner
        self.current_plan_tree = None

    def generate_hierarchical_plan(self, task_description: str, robot_state: Dict[str, Any]) -> Optional[PlanNode]:
        """Generate a hierarchical plan for the given task"""
        # First, generate high-level plan using LLM
        high_level_plan = self.llm_planner.generate_plan(task_description, robot_state)
        if not high_level_plan:
            return None

        # Create root task node
        root_node = PlanNode(PlanLevel.TASK, task_description)

        # Decompose into subtasks
        for action in high_level_plan.actions:
            subtask_node = PlanNode(PlanLevel.SUBTASK, action.description)
            subtask_node.parameters = action.parameters

            # Decompose subtask into actions
            action_node = PlanNode(PlanLevel.ACTION, f"Execute {action.action_type}")
            action_node.parameters = action.parameters

            # Add primitives (simplified - in practice, this would be more detailed)
            primitive_node = PlanNode(PlanLevel.PRIMITIVE, f"Primitive: {action.action_type}")
            primitive_node.parameters = action.parameters

            # Build hierarchy: TASK -> SUBTASK -> ACTION -> PRIMITIVE
            subtask_node.add_child(action_node)
            action_node.add_child(primitive_node)
            root_node.add_child(subtask_node)

        self.current_plan_tree = root_node
        return root_node

    def execute_plan_tree(self, plan_tree: PlanNode, execution_callback=None):
        """Execute the hierarchical plan tree"""
        plan_tree.status = "executing"
        plan_tree.start_time = time.time()

        for subtask in plan_tree.children:
            subtask.status = "executing"
            subtask.start_time = time.time()

            for action in subtask.children:
                action.status = "executing"
                action.start_time = time.time()

                # Execute primitive actions
                for primitive in action.children:
                    primitive.status = "executing"
                    primitive.start_time = time.time()

                    # Execute the primitive action
                    success = self.execute_primitive_action(primitive)

                    primitive.end_time = time.time()
                    primitive.status = "completed" if success else "failed"

                    if execution_callback:
                        execution_callback(primitive)

                    if not success:
                        action.status = "failed"
                        subtask.status = "failed"
                        plan_tree.status = "failed"
                        return False

                action.end_time = time.time()
                action.status = "completed"

            subtask.end_time = time.time()
            subtask.status = "completed"

        plan_tree.end_time = time.time()
        plan_tree.status = "completed"
        return True

    def execute_primitive_action(self, primitive: PlanNode) -> bool:
        """Execute a primitive action"""
        # In a real implementation, this would call the actual robot action
        # For this example, we'll simulate execution
        action_type = primitive.parameters.get('action_type', '')

        self.get_logger().info(f"Executing primitive: {action_type}")

        # Simulate action execution
        time.sleep(0.5)  # Simulate execution time

        # Return success (in practice, check actual execution results)
        return True

    def get_logger(self):
        """Helper to access logger"""
        return self.llm_planner.get_logger() if hasattr(self.llm_planner, 'get_logger') else print


class HierarchicalPlanningNode(Node):
    def __init__(self):
        super().__init__('hierarchical_planning_node')

        # Parameters (assuming LLM planner is already initialized)
        self.declare_parameter('enable_hierarchical_planning', True)
        self.enable_hierarchical_planning = self.get_parameter('enable_hierarchical_planning').value

        # Initialize hierarchical planner (LLM planner would be passed in)
        # For this example, we'll create a simple mock
        self.hierarchical_planner = HierarchicalPlanner(None)

        # Publishers
        self.plan_tree_pub = self.create_publisher(String, '/hierarchical_plan', 10)
        self.execution_status_pub = self.create_publisher(String, '/execution_status', 10)

        # Subscribers
        self.hierarchical_task_sub = self.create_subscription(
            String, '/hierarchical_task', self.hierarchical_task_callback, 10
        )

        self.get_logger().info("Hierarchical Planning Node initialized")

    def hierarchical_task_callback(self, msg):
        """Handle hierarchical task requests"""
        task_description = msg.data
        self.get_logger().info(f"Received hierarchical task: {task_description}")

        if not self.enable_hierarchical_planning:
            self.get_logger().warn("Hierarchical planning is disabled")
            return

        # Get current robot state
        robot_state = {
            'position': {'x': 0.0, 'y': 0.0, 'theta': 0.0},
            'battery_level': 0.8,
            'tools': ['gripper', 'camera'],
            'environment': 'indoor'
        }

        # Generate hierarchical plan
        plan_tree = self.hierarchical_planner.generate_hierarchical_plan(task_description, robot_state)

        if plan_tree:
            self.get_logger().info(f"Generated hierarchical plan with {len(plan_tree.children)} subtasks")

            # Publish plan tree
            plan_msg = String()
            plan_msg.data = json.dumps(plan_tree.to_dict(), indent=2)
            self.plan_tree_pub.publish(plan_msg)

            # Execute plan
            success = self.hierarchical_planner.execute_plan_tree(
                plan_tree,
                execution_callback=self.execution_status_callback
            )

            status_msg = String()
            status_msg.data = f"Plan execution {'succeeded' if success else 'failed'}"
            self.execution_status_pub.publish(status_msg)
        else:
            self.get_logger().error("Failed to generate hierarchical plan")

    def execution_status_callback(self, primitive_node):
        """Callback for execution status updates"""
        status_msg = String()
        status_msg.data = f"Executed: {primitive_node.description} - Status: {primitive_node.status}"
        self.execution_status_pub.publish(status_msg)

def main(args=None):
    rclpy.init(args=args)
    node = HierarchicalPlanningNode()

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

## Plan Validation and Safety Checks

### Safe Planning Implementation

```python
# safe_planning.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Bool
from geometry_msgs.msg import Pose, Point
from sensor_msgs.msg import LaserScan
from nav_msgs.msg import OccupancyGrid
import json
import time
from typing import List, Dict, Any, Optional
from dataclasses import dataclass

@dataclass
class SafetyConstraint:
    """Defines a safety constraint for planning"""
    name: str
    description: str
    check_function: callable
    severity: str  # 'low', 'medium', 'high', 'critical'

class SafetyValidator:
    """Validates plans for safety compliance"""

    def __init__(self):
        self.constraints = self.define_safety_constraints()
        self.robot_params = {
            'max_speed': 0.5,      # m/s
            'max_angular_speed': 0.5,  # rad/s
            'min_obstacle_distance': 0.3,  # m
            'max_payload': 2.0,    # kg
            'max_reach': 1.0       # m
        }

    def define_safety_constraints(self) -> List[SafetyConstraint]:
        """Define all safety constraints"""
        constraints = [
            SafetyConstraint(
                name="obstacle_collision",
                description="Ensure path does not collide with obstacles",
                check_function=self.check_obstacle_collision,
                severity="critical"
            ),
            SafetyConstraint(
                name="speed_limit",
                description="Ensure robot does not exceed speed limits",
                check_function=self.check_speed_limit,
                severity="high"
            ),
            SafetyConstraint(
                name="payload_limit",
                description="Ensure robot does not exceed payload limits",
                check_function=self.check_payload_limit,
                severity="high"
            ),
            SafetyConstraint(
                name="reachable_destination",
                description="Ensure destination is within robot's reach",
                check_function=self.check_reachable_destination,
                severity="critical"
            ),
            SafetyConstraint(
                name="battery_level",
                description="Ensure sufficient battery for task completion",
                check_function=self.check_battery_level,
                severity="medium"
            )
        ]
        return constraints

    def validate_plan(self, plan: Dict[str, Any], environment_state: Dict[str, Any]) -> Dict[str, Any]:
        """Validate a plan against all safety constraints"""
        results = {
            'is_safe': True,
            'violations': [],
            'warnings': [],
            'suggestions': []
        }

        for constraint in self.constraints:
            try:
                is_valid, message, suggestion = constraint.check_function(plan, environment_state)

                if not is_valid:
                    if constraint.severity in ['critical', 'high']:
                        results['violations'].append({
                            'constraint': constraint.name,
                            'message': message,
                            'severity': constraint.severity
                        })
                        results['is_safe'] = False
                    else:
                        results['warnings'].append({
                            'constraint': constraint.name,
                            'message': message,
                            'severity': constraint.severity
                        })

                    if suggestion:
                        results['suggestions'].append(suggestion)

            except Exception as e:
                results['violations'].append({
                    'constraint': constraint.name,
                    'message': f"Error checking constraint: {str(e)}",
                    'severity': 'critical'
                })
                results['is_safe'] = False

        return results

    def check_obstacle_collision(self, plan: Dict[str, Any], env_state: Dict[str, Any]) -> tuple:
        """Check if plan path collides with obstacles"""
        # Get obstacle information from environment state
        obstacles = env_state.get('obstacles', [])
        robot_pose = env_state.get('robot_pose', {'x': 0.0, 'y': 0.0})

        # Check each action in the plan
        for action in plan.get('actions', []):
            if action.get('action_type') == 'move_to':
                target_pose = action.get('parameters', {}).get('pose', {})
                target_x = target_pose.get('x', 0.0)
                target_y = target_pose.get('y', 0.0)

                # Check distance to obstacles
                for obstacle in obstacles:
                    obs_x = obstacle.get('x', 0.0)
                    obs_y = obstacle.get('y', 0.0)
                    distance = ((target_x - obs_x)**2 + (target_y - obs_y)**2)**0.5

                    if distance < self.robot_params['min_obstacle_distance']:
                        return False, f"Path collides with obstacle at ({obs_x}, {obs_y})", \
                               f"Adjust path to maintain {self.robot_params['min_obstacle_distance']}m clearance"

        return True, "No obstacle collisions detected", None

    def check_speed_limit(self, plan: Dict[str, Any], env_state: Dict[str, Any]) -> tuple:
        """Check if plan respects speed limits"""
        for action in plan.get('actions', []):
            if action.get('action_type') == 'move_to':
                speed = action.get('parameters', {}).get('speed', 0.0)
                if speed > self.robot_params['max_speed']:
                    return False, f"Speed {speed} exceeds maximum {self.robot_params['max_speed']}", \
                           f"Limit speed to {self.robot_params['max_speed']} m/s"

        return True, "Speed limits respected", None

    def check_payload_limit(self, plan: Dict[str, Any], env_state: Dict[str, Any]) -> tuple:
        """Check if plan respects payload limits"""
        total_payload = 0.0
        for action in plan.get('actions', []):
            if action.get('action_type') == 'pick_object':
                object_weight = action.get('parameters', {}).get('weight', 0.0)
                total_payload += object_weight
                if total_payload > self.robot_params['max_payload']:
                    return False, f"Total payload {total_payload}kg exceeds maximum {self.robot_params['max_payload']}kg", \
                           f"Reduce payload or use multiple trips"

        return True, "Payload limits respected", None

    def check_reachable_destination(self, plan: Dict[str, Any], env_state: Dict[str, Any]) -> tuple:
        """Check if destination is within robot's reach"""
        robot_pose = env_state.get('robot_pose', {'x': 0.0, 'y': 0.0})

        for action in plan.get('actions', []):
            if action.get('action_type') == 'move_to':
                target_pose = action.get('parameters', {}).get('pose', {})
                target_x = target_pose.get('x', 0.0)
                target_y = target_pose.get('y', 0.0)

                distance = ((target_x - robot_pose['x'])**2 + (target_y - robot_pose['y'])**2)**0.5

                if distance > self.robot_params['max_reach']:
                    return False, f"Destination at ({target_x}, {target_y}) is out of reach", \
                           f"Destination must be within {self.robot_params['max_reach']}m"

        return True, "All destinations are reachable", None

    def check_battery_level(self, plan: Dict[str, Any], env_state: Dict[str, Any]) -> tuple:
        """Check if battery level is sufficient for plan execution"""
        battery_level = env_state.get('battery_level', 1.0)  # 0.0 to 1.0
        estimated_duration = plan.get('estimated_duration', 0.0)

        # Simple battery consumption model: 0.1 per hour of operation
        battery_consumption = estimated_duration * (0.1 / 3600)  # Convert to seconds

        if battery_level - battery_consumption < 0.1:  # Keep 10% safety margin
            return False, f"Insufficient battery for plan (estimated {estimated_duration}s)", \
                   "Recharge robot or reduce plan complexity"

        return True, "Battery level sufficient", None


class SafePlanningNode(Node):
    def __init__(self):
        super().__init__('safe_planning_node')

        # Initialize safety validator
        self.safety_validator = SafetyValidator()

        # Publishers
        self.safe_plan_pub = self.create_publisher(String, '/safe_plan', 10)
        self.safety_status_pub = self.create_publisher(String, '/safety_status', 10)
        self.safety_violation_pub = self.create_publisher(Bool, '/safety_violation', 10)

        # Subscribers
        self.unsafe_plan_sub = self.create_subscription(
            String, '/generated_plan', self.plan_validation_callback, 10
        )
        self.environment_sub = self.create_subscription(
            OccupancyGrid, '/map', self.environment_callback, 10
        )

        # Internal state
        self.current_environment = {}
        self.last_safety_check = time.time()

        self.get_logger().info("Safe Planning Node initialized")

    def environment_callback(self, msg):
        """Update environment state from occupancy grid"""
        # Process occupancy grid to extract obstacle information
        # This is a simplified version - in practice, this would be more complex
        self.current_environment = {
            'map_resolution': msg.info.resolution,
            'map_origin': {
                'x': msg.info.origin.position.x,
                'y': msg.info.origin.position.y
            },
            'obstacles': self.extract_obstacles_from_grid(msg)
        }

    def extract_obstacles_from_grid(self, grid_msg) -> List[Dict[str, float]]:
        """Extract obstacle positions from occupancy grid"""
        obstacles = []
        resolution = grid_msg.info.resolution
        origin_x = grid_msg.info.origin.position.x
        origin_y = grid_msg.info.origin.position.y

        # Find occupied cells (value > 50)
        for i, cell_value in enumerate(grid_msg.data):
            if cell_value > 50:  # Occupied
                # Convert grid index to world coordinates
                grid_x = i % grid_msg.info.width
                grid_y = i // grid_msg.info.width

                world_x = origin_x + grid_x * resolution
                world_y = origin_y + grid_y * resolution

                obstacles.append({
                    'x': world_x,
                    'y': world_y,
                    'probability': cell_value / 100.0
                })

        return obstacles

    def plan_validation_callback(self, msg):
        """Validate incoming plan for safety"""
        try:
            plan_data = json.loads(msg.data)

            # Get current environment state
            env_state = self.current_environment.copy()
            env_state['robot_pose'] = {'x': 0.0, 'y': 0.0}  # Would come from odometry
            env_state['battery_level'] = 0.8  # Would come from battery monitor

            # Validate plan
            validation_results = self.safety_validator.validate_plan(plan_data, env_state)

            # Publish safety status
            status_msg = String()
            status_msg.data = json.dumps(validation_results, indent=2)
            self.safety_status_pub.publish(status_msg)

            # Check if plan is safe
            safety_violation_msg = Bool()
            safety_violation_msg.data = not validation_results['is_safe']
            self.safety_violation_pub.publish(safety_violation_msg)

            if validation_results['is_safe']:
                # Plan is safe, publish it
                safe_plan_msg = String()
                safe_plan_msg.data = msg.data
                self.safe_plan_pub.publish(safe_plan_msg)

                self.get_logger().info("Plan validated as safe")
            else:
                # Plan has violations, log them
                violations = validation_results['violations']
                for violation in violations:
                    self.get_logger().error(f"Safety violation: {violation['message']}")

                # Publish suggestions for plan improvement
                if validation_results['suggestions']:
                    self.get_logger().info("Suggestions: " + "; ".join(validation_results['suggestions']))

        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in plan validation")
        except Exception as e:
            self.get_logger().error(f"Error validating plan: {e}")

def main(args=None):
    rclpy.init(args=args)
    node = SafePlanningNode()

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

## Dynamic Replanning

### Adaptive Planning System

```python
# dynamic_replanning.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Bool
from sensor_msgs.msg import LaserScan, Image
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry
import json
import time
from typing import Dict, Any, Optional
import threading

class DynamicReplanner:
    """Handles dynamic replanning based on environmental changes"""

    def __init__(self, llm_planner):
        self.llm_planner = llm_planner
        self.current_plan = None
        self.plan_execution_state = "idle"
        self.replan_required = False
        self.replan_reason = ""
        self.environment_changes = []

        # Replanning triggers
        self.obstacle_threshold = 0.5  # meters
        self.position_threshold = 0.3  # meters
        self.time_threshold = 30.0     # seconds

    def update_environment(self, sensor_data: Dict[str, Any]):
        """Update environment based on sensor data"""
        # Check for new obstacles
        if 'laser_scan' in sensor_data:
            obstacles = self.process_laser_scan(sensor_data['laser_scan'])
            if obstacles:
                self.environment_changes.append({
                    'type': 'obstacle_detected',
                    'data': obstacles,
                    'timestamp': time.time()
                })

        # Check for position drift
        if 'odometry' in sensor_data:
            position_error = self.check_position_accuracy(sensor_data['odometry'])
            if position_error > self.position_threshold:
                self.environment_changes.append({
                    'type': 'position_drift',
                    'data': {'error': position_error},
                    'timestamp': time.time()
                })

    def process_laser_scan(self, scan_data: Dict[str, Any]) -> list:
        """Process laser scan for new obstacles"""
        obstacles = []

        # Check for obstacles closer than threshold
        for i, range_val in enumerate(scan_data.get('ranges', [])):
            if 0 < range_val < self.obstacle_threshold:
                angle = scan_data.get('angle_min', 0) + i * scan_data.get('angle_increment', 0)
                obstacles.append({
                    'range': range_val,
                    'angle': angle,
                    'x': range_val * math.cos(angle),
                    'y': range_val * math.sin(angle)
                })

        return obstacles

    def check_position_accuracy(self, odom_data: Dict[str, Any]) -> float:
        """Check if current position matches expected"""
        # In practice, this would compare with planned trajectory
        # For this example, return a simulated error
        return 0.0  # No error for now

    def check_replanning_conditions(self) -> tuple:
        """Check if replanning is needed"""
        current_time = time.time()

        # Check if enough time has passed since last replan
        if self.current_plan and (current_time - self.current_plan.get('created_at', 0)) > self.time_threshold:
            return True, "Plan timeout exceeded"

        # Check for environment changes
        recent_changes = [change for change in self.environment_changes
                         if current_time - change['timestamp'] < 5.0]  # Last 5 seconds

        if recent_changes:
            change_types = [change['type'] for change in recent_changes]
            return True, f"Environment changes detected: {', '.join(change_types)}"

        return False, ""

    def generate_replan_request(self, reason: str) -> Optional[Dict[str, Any]]:
        """Generate a replanning request"""
        if not self.current_plan:
            return None

        # Create a new task description based on current state and reason
        replan_task = {
            'original_task': self.current_plan.get('task_description', ''),
            'current_state': self.get_current_state(),
            'reason_for_replan': reason,
            'remaining_subtasks': self.get_remaining_subtasks()
        }

        return replan_task

    def get_current_state(self) -> Dict[str, Any]:
        """Get current robot state"""
        # In practice, this would come from robot state publisher
        return {
            'position': {'x': 0.0, 'y': 0.0, 'theta': 0.0},
            'battery_level': 0.7,
            'executed_actions': [],
            'failed_attempts': 0
        }

    def get_remaining_subtasks(self) -> list:
        """Get remaining subtasks from current plan"""
        # In practice, this would track which subtasks are completed
        return self.current_plan.get('actions', []) if self.current_plan else []


class DynamicReplanningNode(Node):
    def __init__(self):
        super().__init__('dynamic_replanning_node')

        # Initialize dynamic replanner
        # For this example, we'll use a mock LLM planner
        self.dynamic_replanner = DynamicReplanner(None)

        # Publishers
        self.replan_request_pub = self.create_publisher(String, '/replan_request', 10)
        self.replan_status_pub = self.create_publisher(String, '/replan_status', 10)

        # Subscribers
        self.scan_sub = self.create_subscription(
            LaserScan, '/scan', self.scan_callback, 10
        )
        self.odom_sub = self.create_subscription(
            Odometry, '/odom', self.odom_callback, 10
        )
        self.plan_status_sub = self.create_subscription(
            String, '/plan_execution_status', self.plan_status_callback, 10
        )

        # Timer for checking replanning conditions
        self.replan_timer = self.create_timer(1.0, self.check_replanning)

        # Internal state
        self.last_replan_time = time.time()
        self.replan_lock = threading.Lock()

        self.get_logger().info("Dynamic Replanning Node initialized")

    def scan_callback(self, msg):
        """Handle laser scan data"""
        scan_data = {
            'ranges': list(msg.ranges),
            'angle_min': msg.angle_min,
            'angle_max': msg.angle_max,
            'angle_increment': msg.angle_increment
        }

        sensor_data = {'laser_scan': scan_data}
        self.dynamic_replanner.update_environment(sensor_data)

    def odom_callback(self, msg):
        """Handle odometry data"""
        odom_data = {
            'position': {
                'x': msg.pose.pose.position.x,
                'y': msg.pose.pose.position.y,
                'z': msg.pose.pose.position.z
            },
            'orientation': {
                'x': msg.pose.pose.orientation.x,
                'y': msg.pose.pose.orientation.y,
                'z': msg.pose.pose.orientation.z,
                'w': msg.pose.pose.orientation.w
            },
            'linear_velocity': {
                'x': msg.twist.twist.linear.x,
                'y': msg.twist.twist.linear.y,
                'z': msg.twist.twist.linear.z
            }
        }

        sensor_data = {'odometry': odom_data}
        self.dynamic_replanner.update_environment(sensor_data)

    def plan_status_callback(self, msg):
        """Handle plan execution status"""
        try:
            status_data = json.loads(msg.data)

            # Update current plan if provided
            if 'plan' in status_data:
                self.dynamic_replanner.current_plan = status_data['plan']

            # Check if plan execution failed
            if status_data.get('status') == 'failed':
                with self.replan_lock:
                    self.dynamic_replanner.replan_required = True
                    self.dynamic_replanner.replan_reason = status_data.get('error', 'Plan execution failed')

        except json.JSONDecodeError:
            self.get_logger().error("Invalid JSON in plan status")

    def check_replanning(self):
        """Check if replanning is needed"""
        needs_replan, reason = self.dynamic_replanner.check_replanning_conditions()

        if needs_replan:
            with self.replan_lock:
                if time.time() - self.last_replan_time > 5.0:  # Avoid frequent replanning
                    replan_request = self.dynamic_replanner.generate_replan_request(reason)

                    if replan_request:
                        # Publish replan request
                        request_msg = String()
                        request_msg.data = json.dumps(replan_request, indent=2)
                        self.replan_request_pub.publish(request_msg)

                        self.get_logger().info(f"Replanning requested: {reason}")

                        # Update replan time
                        self.last_replan_time = time.time()

                        # Publish status
                        status_msg = String()
                        status_msg.data = f"Replanning: {reason}"
                        self.replan_status_pub.publish(status_msg)

def main(args=None):
    rclpy.init(args=args)
    node = DynamicReplanningNode()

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

## Hands-on Exercise: Complete LLM Planning System

### Task: Implement a complete LLM cognitive planning system

Create a complete system that:
1. Accepts high-level task descriptions
2. Uses LLM to generate detailed action plans
3. Validates plans for safety and feasibility
4. Implements hierarchical planning
5. Handles dynamic replanning based on environmental changes

### Implementation Steps:

1. **Set up LLM integration** for plan generation
2. **Implement hierarchical planning** with multiple abstraction levels
3. **Add safety validation** to ensure plan safety
4. **Create dynamic replanning** system for environmental changes
5. **Test with various task descriptions**

### Launch Configuration

```xml
<!-- llm_planning_system.launch.py -->
from launch import LaunchDescription
from launch_ros.actions import Node
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration

def generate_launch_description():
    openai_api_key = LaunchConfiguration('openai_api_key')

    return LaunchDescription([
        # Declare launch arguments
        DeclareLaunchArgument(
            'openai_api_key',
            default_value='',
            description='OpenAI API key for LLM planning'
        ),

        # LLM planning node
        Node(
            package='your_package',
            executable='llm_planning_node',
            name='llm_planning_node',
            parameters=[
                {'openai_api_key': openai_api_key},
                {'llm_model': 'gpt-4'},
                {'max_plan_duration': 300.0}
            ]
        ),

        # Hierarchical planning node
        Node(
            package='your_package',
            executable='hierarchical_planning_node',
            name='hierarchical_planning_node',
            parameters=[
                {'enable_hierarchical_planning': True}
            ]
        ),

        # Safe planning node
        Node(
            package='your_package',
            executable='safe_planning_node',
            name='safe_planning_node'
        ),

        # Dynamic replanning node
        Node(
            package='your_package',
            executable='dynamic_replanning_node',
            name='dynamic_replanning_node'
        )
    ])
```

### Testing Commands:

```bash
# Launch the complete LLM planning system
ros2 launch your_package llm_planning_system.launch.py openai_api_key:=your_api_key_here

# Send high-level tasks
ros2 topic pub /high_level_task std_msgs/String "data: 'Go to kitchen and bring me a cup'"

# Monitor planning process
ros2 topic echo /generated_plan
ros2 topic echo /safety_status
ros2 topic echo /hierarchical_plan

# Test with different tasks
ros2 topic pub /high_level_task std_msgs/String "data: 'Navigate to bedroom and turn on the light'"
ros2 topic pub /high_level_task std_msgs/String "data: 'Clean the living room'"
```

## Summary

This chapter covered LLM cognitive planning for robot tasks, implementing systems that use large language models to decompose high-level tasks into executable action sequences. You learned to create hierarchical planning systems, implement safety validation checks, and handle dynamic replanning based on environmental changes. The integration of LLMs with robotic systems enables more sophisticated and flexible robot behaviors.

## Next Steps

In the next chapter, we'll build the complete capstone system that integrates vision, navigation, and manipulation capabilities to create autonomous humanoid systems that can execute complex voice → plan → navigate → detect → manipulate tasks.