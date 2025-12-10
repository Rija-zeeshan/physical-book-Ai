---
sidebar_position: 4
---

# Chapter 3: Nav2 Path Planning for Humanoid Robots

## Overview

Navigation 2 (Nav2) is ROS 2's state-of-the-art navigation framework, specifically designed for mobile robots. For humanoid robots, Nav2 requires specialized configuration to account for bipedal locomotion patterns, balance constraints, and unique kinematic properties. This chapter covers configuring Nav2 for humanoid robots and implementing specialized path planning algorithms.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Configure Nav2 for bipedal humanoid robot kinematics
2. Implement balance-aware path planning algorithms
3. Adapt navigation behaviors for humanoid locomotion constraints
4. Integrate perception data with humanoid-specific navigation
5. Optimize navigation performance for real-time humanoid applications

## Nav2 Architecture for Humanoid Robots

Nav2 consists of several key components that need to be adapted for humanoid robots:

### Core Components

1. **Global Planner**: Generates optimal paths considering humanoid kinematics
2. **Local Planner**: Executes real-time trajectory following with balance constraints
3. **Costmap 2D**: Represents environment with humanoid-specific cost calculations
4. **Behavior Tree**: Controls navigation behaviors and recovery actions
5. **Controllers**: Interface with humanoid robot's walking controller

### Humanoid-Specific Considerations

- **Balance Constraints**: Paths must maintain center of mass stability
- **Step Planning**: Consider discrete foot placement locations
- **Gait Patterns**: Account for walking, turning, and stepping behaviors
- **Dynamic Stability**: Maintain stability during navigation maneuvers

## Nav2 Configuration for Humanoid Robots

### Basic Configuration Setup

```yaml
# nav2_params_humanoid.yaml
amcl:
  ros__parameters:
    use_sim_time: True
    alpha1: 0.2
    alpha2: 0.2
    alpha3: 0.2
    alpha4: 0.2
    alpha5: 0.2
    base_frame_id: "base_footprint"
    beam_skip_distance: 0.5
    beam_skip_error_threshold: 0.9
    beam_skip_threshold: 0.3
    do_beamskip: false
    global_frame_id: "map"
    lambda_short: 0.1
    laser_likelihood_max_dist: 2.0
    laser_max_range: 100.0
    laser_min_range: -1.0
    laser_model_type: "likelihood_field"
    max_beams: 60
    max_particles: 2000
    min_particles: 500
    odom_frame_id: "odom"
    pf_err: 0.05
    pf_z: 0.5
    recovery_alpha_fast: 0.0
    recovery_alpha_slow: 0.0
    resample_interval: 1
    robot_model_type: "nav2_amcl::DifferentialMotionModel"
    save_pose_rate: 0.5
    sigma_hit: 0.2
    tf_broadcast: true
    transform_tolerance: 1.0
    update_min_a: 0.2
    update_min_d: 0.25
    z_hit: 0.5
    z_max: 0.05
    z_rand: 0.5
    z_short: 0.05

bt_navigator:
  ros__parameters:
    use_sim_time: True
    global_frame: "map"
    robot_base_frame: "base_link"
    odom_topic: "/odom"
    bt_loop_duration: 10
    default_server_timeout: 20
    # Humanoid-specific behavior tree
    plugin_lib_names:
      - nav2_compute_path_to_pose_action_bt_node
      - nav2_follow_path_action_bt_node
      - nav2_back_up_action_bt_node
      - nav2_spin_action_bt_node
      - nav2_wait_action_bt_node
      - nav2_clear_costmap_service_bt_node
      - nav2_is_stuck_condition_bt_node
      - nav2_goal_reached_condition_bt_node
      - nav2_goal_updated_condition_bt_node
      - nav2_initial_pose_received_condition_bt_node
      - nav2_reinitialize_global_localization_service_bt_node
      - nav2_rate_controller_bt_node
      - nav2_distance_controller_bt_node
      - nav2_speed_controller_bt_node
      - nav2_truncate_path_action_bt_node
      - nav2_goal_updater_node_bt_node
      - nav2_recovery_node_bt_node
      - nav2_pipeline_sequence_bt_node
      - nav2_round_robin_node_bt_node
      - nav2_transform_available_condition_bt_node
      - nav2_time_expired_condition_bt_node
      - nav2_path_expiring_timer_condition
      - nav2_distance_traveled_condition_bt_node
      - nav2_single_trigger_bt_node
      - nav2_is_battery_low_condition_bt_node
      - nav2_navigate_through_poses_action_bt_node
      - nav2_navigate_to_pose_action_bt_node

bt_navigator_navigate_through_poses_rclcpp_node:
  ros__parameters:
    use_sim_time: True

bt_navigator_navigate_to_pose_rclcpp_node:
  ros__parameters:
    use_sim_time: True

controller_server:
  ros__parameters:
    use_sim_time: True
    controller_frequency: 20.0
    min_x_velocity_threshold: 0.001
    min_y_velocity_threshold: 0.5
    min_theta_velocity_threshold: 0.001
    # Humanoid-specific controllers
    progress_checker_plugin: "progress_checker"
    goal_checker_plugin: "goal_checker"
    controller_plugins: ["FollowPath"]

    # Humanoid path follower
    FollowPath:
      plugin: "nav2_mppi_controller::Controller"
      time_steps: 32
      control_horizon: 32
      time_delta: 0.25
      power: 1
      velocity_scaling_factor: 1.0
      # Humanoid-specific parameters
      max_linear_speed: 0.3      # Slower for balance
      max_angular_speed: 0.5
      min_linear_speed: 0.05
      min_angular_speed: 0.1
      # Balance constraints
      max_linear_accel: 0.2      # Gentle acceleration for balance
      max_angular_accel: 0.3

    progress_checker:
      plugin: "nav2_controller::SimpleProgressChecker"
      required_movement_radius: 0.5
      movement_time_allowance: 10.0

    goal_checker:
      plugin: "nav2_controller::SimpleGoalChecker"
      xy_goal_tolerance: 0.3    # Larger for humanoid stepping accuracy
      yaw_goal_tolerance: 0.3
      stateful: True

local_costmap:
  local_costmap:
    ros__parameters:
      update_frequency: 5.0
      publish_frequency: 2.0
      global_frame: "odom"
      robot_base_frame: "base_link"
      use_sim_time: True
      rolling_window: true
      width: 6
      height: 6
      resolution: 0.05          # Higher resolution for foot placement
      robot_radius: 0.3         # Humanoid-specific radius
      # Footprint for bipedal robot
      footprint: "[[-0.2, -0.15], [-0.2, 0.15], [0.2, 0.15], [0.2, -0.15]]"
      plugins: ["voxel_layer", "inflation_layer"]
      inflation_layer:
        plugin: "nav2_costmap_2d::InflationLayer"
        cost_scaling_factor: 3.0
        inflation_radius: 0.55
      voxel_layer:
        plugin: "nav2_costmap_2d::VoxelLayer"
        enabled: True
        publish_voxel_map: True
        origin_z: 0.0
        z_resolution: 0.2
        z_voxels: 8
        max_obstacle_height: 2.0
        mark_threshold: 0
        observation_sources: scan
        scan:
          topic: "/scan"
          max_obstacle_height: 2.0
          clearing: True
          marking: True
          data_type: "LaserScan"
          raytrace_max_range: 3.0
          raytrace_min_range: 0.0
          obstacle_max_range: 2.5
          obstacle_min_range: 0.0

global_costmap:
  global_costmap:
    ros__parameters:
      update_frequency: 1.0
      publish_frequency: 1.0
      global_frame: "map"
      robot_base_frame: "base_link"
      use_sim_time: True
      robot_radius: 0.3
      resolution: 0.05
      # Larger footprint for planning around obstacles
      footprint: "[[-0.3, -0.2], [-0.3, 0.2], [0.3, 0.2], [0.3, -0.2]]"
      plugins: ["static_layer", "obstacle_layer", "inflation_layer"]
      obstacle_layer:
        plugin: "nav2_costmap_2d::ObstacleLayer"
        enabled: True
        observation_sources: scan
        scan:
          topic: "/scan"
          max_obstacle_height: 2.0
          clearing: True
          marking: True
          data_type: "LaserScan"
      static_layer:
        plugin: "nav2_costmap_2d::StaticLayer"
        map_subscribe_transient_local: True
      inflation_layer:
        plugin: "nav2_costmap_2d::InflationLayer"
        cost_scaling_factor: 3.0
        inflation_radius: 0.6

planner_server:
  ros__parameters:
    expected_planner_frequency: 20.0
    use_sim_time: True
    # Humanoid-specific planner
    planner_plugins: ["GridBased"]
    GridBased:
      # Use A* with humanoid-specific heuristics
      plugin: "nav2_navfn_planner::NavfnPlanner"
      tolerance: 0.5
      use_astar: true
      allow_unknown: true
      # Balance-aware parameters
      visualize_potential: false

smoother_server:
  ros__parameters:
    use_sim_time: True
    smoother_plugins: ["simple_smoother"]
    simple_smoother:
      plugin: "nav2_smoother::SimpleSmoother"
      tolerance: 1.0e-10
      max_its: 1000
      do_refinement: True

waypoint_follower:
  ros__parameters:
    use_sim_time: True
    loop_rate: 20
    stop_on_failure: false
    waypoint_task_executor_plugin: "wait_at_waypoint"
    wait_at_waypoint:
      plugin: "nav2_waypoint_follower::WaitAtWaypoint"
      enabled: true
      waypoint_pause_duration: 200
```

## Humanoid-Specific Path Planning

### Balance-Aware Path Planning

```python
# balance_aware_planner.py
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Path
from geometry_msgs.msg import PoseStamped, Point
from visualization_msgs.msg import Marker, MarkerArray
from std_msgs.msg import ColorRGBA
from builtin_interfaces.msg import Duration
import numpy as np
from scipy.spatial.distance import cdist
from scipy.interpolate import interp1d
from typing import List, Tuple
import heapq

class BalanceAwarePlanner:
    """Path planner that considers humanoid balance constraints"""

    def __init__(self, robot_params):
        self.robot_params = robot_params  # Height, step length, etc.
        self.com_height = robot_params.get('com_height', 0.8)  # Center of mass height
        self.step_length = robot_params.get('step_length', 0.3)  # Max step length
        self.step_width = robot_params.get('step_width', 0.2)   # Step width
        self.max_ankle_angle = robot_params.get('max_ankle_angle', 0.3)  # Max ankle angle (rad)

    def plan_path(self, start: np.ndarray, goal: np.ndarray, occupancy_grid) -> List[np.ndarray]:
        """Plan path considering balance constraints"""
        # Use modified A* that considers balance
        path = self.balance_aware_a_star(start, goal, occupancy_grid)

        # Smooth path for humanoid locomotion
        smoothed_path = self.smooth_for_humanoid(path)

        # Generate footstep plan
        footsteps = self.generate_footsteps(smoothed_path)

        return smoothed_path, footsteps

    def balance_aware_a_star(self, start: np.ndarray, goal: np.ndarray, occupancy_grid) -> List[np.ndarray]:
        """A* algorithm modified for balance constraints"""
        # Define heuristic that considers balance
        def heuristic(pos, goal):
            # Standard Euclidean distance
            dist = np.linalg.norm(pos - goal)

            # Add penalty for areas that might affect balance
            grid_x, grid_y = self.world_to_grid(pos)
            if 0 <= grid_x < occupancy_grid.shape[0] and 0 <= grid_y < occupancy_grid.shape[1]:
                if occupancy_grid[grid_x, grid_y] > 50:  # Obstacle or high cost
                    dist += 10  # High penalty

            return dist

        # Priority queue: (f_score, g_score, position)
        open_set = [(heuristic(start, goal), 0, tuple(start))]
        came_from = {}
        g_score = {tuple(start): 0}
        f_score = {tuple(start): heuristic(start, goal)}

        # Possible humanoid steps (considering step constraints)
        step_offsets = self.get_valid_humanoid_steps()

        while open_set:
            current_f, current_g, current = heapq.heappop(open_set)

            if np.linalg.norm(np.array(current) - goal) < 0.1:  # Goal reached
                path = self.reconstruct_path(came_from, current)
                return path

            # Explore neighbors considering humanoid step constraints
            for step in step_offsets:
                neighbor = np.array(current) + np.array(step)
                neighbor_tuple = tuple(neighbor)

                # Check if step is valid for humanoid
                if not self.is_valid_humanoid_step(current, neighbor, occupancy_grid):
                    continue

                tentative_g = current_g + np.linalg.norm(np.array(step))

                if neighbor_tuple not in g_score or tentative_g < g_score[neighbor_tuple]:
                    came_from[neighbor_tuple] = current
                    g_score[neighbor_tuple] = tentative_g
                    f_score[neighbor_tuple] = tentative_g + heuristic(neighbor, goal)
                    heapq.heappush(open_set, (f_score[neighbor_tuple], tentative_g, neighbor_tuple))

        return []  # No path found

    def get_valid_humanoid_steps(self) -> List[np.ndarray]:
        """Get possible step directions for humanoid"""
        steps = []

        # Forward steps
        for step_length in [0.1, 0.2, 0.3]:
            steps.append([step_length, 0.0])

        # Sideways steps (smaller for stability)
        for step_width in [0.05, 0.1, 0.15]:
            steps.append([0.0, step_width])
            steps.append([0.0, -step_width])

        # Diagonal steps
        for step_length in [0.1, 0.2]:
            for step_width in [0.05, 0.1]:
                steps.append([step_length, step_width])
                steps.append([step_length, -step_width])

        return steps

    def is_valid_humanoid_step(self, current: np.ndarray, neighbor: np.ndarray, occupancy_grid) -> bool:
        """Check if a step is valid considering humanoid constraints"""
        # Check if position is in bounds
        grid_x, grid_y = self.world_to_grid(neighbor)
        if not (0 <= grid_x < occupancy_grid.shape[0] and 0 <= grid_y < occupancy_grid.shape[1]):
            return False

        # Check if cell is free
        if occupancy_grid[grid_x, grid_y] > 50:  # Occupied or high cost
            return False

        # Check step length constraint
        step_vector = neighbor - np.array(current)
        step_length = np.linalg.norm(step_vector)
        if step_length > self.step_length:
            return False

        # Check if step is too wide (affects balance)
        if abs(step_vector[1]) > self.step_width:
            return False

        return True

    def smooth_for_humanoid(self, path: List[np.ndarray]) -> List[np.ndarray]:
        """Smooth path for humanoid locomotion"""
        if len(path) < 3:
            return path

        # Convert to numpy array for processing
        path_array = np.array(path)

        # Apply smoothing that considers curvature (important for balance)
        smoothed_path = []

        for i in range(len(path_array)):
            if i == 0 or i == len(path_array) - 1:
                # Keep start and end points
                smoothed_path.append(path_array[i])
            else:
                # Smooth with neighbors but consider curvature
                prev_point = path_array[i-1]
                curr_point = path_array[i]
                next_point = path_array[i+1]

                # Calculate direction changes to avoid sharp turns that affect balance
                dir1 = curr_point - prev_point
                dir2 = next_point - curr_point
                angle_change = self.angle_between_vectors(dir1, dir2)

                if angle_change > 0.5:  # Too sharp, interpolate
                    new_point = (prev_point + next_point) / 2
                    smoothed_path.append(new_point)
                else:
                    # Gentle smoothing
                    smoothed_point = 0.25 * prev_point + 0.5 * curr_point + 0.25 * next_point
                    smoothed_path.append(smoothed_point)

        return smoothed_path

    def generate_footsteps(self, path: List[np.ndarray]) -> List[Tuple[np.ndarray, str]]:
        """Generate footstep plan from path"""
        footsteps = []

        if len(path) < 2:
            return footsteps

        # Start with left foot
        current_foot = 'left'

        for i in range(len(path) - 1):
            # Determine foot placement considering step constraints
            step_start = path[i]
            step_end = path[i + 1]

            # For humanoid, we might take multiple steps between path waypoints
            # depending on step length constraints
            step_vector = step_end - step_start
            distance = np.linalg.norm(step_vector)

            # Calculate number of steps needed
            num_steps = max(1, int(distance / (self.step_length * 0.8)))  # 80% of max for safety

            for j in range(num_steps):
                t = j / num_steps
                foot_pos = step_start + t * step_vector
                footsteps.append((foot_pos, current_foot))

                # Alternate feet
                current_foot = 'right' if current_foot == 'left' else 'left'

        return footsteps

    def world_to_grid(self, pos: np.ndarray) -> Tuple[int, int]:
        """Convert world coordinates to grid coordinates"""
        # This is a simplified version - in practice, you'd use costmap info
        grid_x = int(pos[0] * 10)  # Assuming 0.1m resolution
        grid_y = int(pos[1] * 10)
        return grid_x, grid_y

    def angle_between_vectors(self, v1: np.ndarray, v2: np.ndarray) -> float:
        """Calculate angle between two vectors"""
        cos_angle = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2))
        cos_angle = np.clip(cos_angle, -1.0, 1.0)  # Prevent numerical errors
        return np.arccos(cos_angle)

    def reconstruct_path(self, came_from: dict, current: tuple) -> List[np.ndarray]:
        """Reconstruct path from A* result"""
        path = [np.array(current)]
        current_tuple = current

        while current_tuple in came_from:
            current_tuple = came_from[current_tuple]
            path.append(np.array(current_tuple))

        path.reverse()
        return path


class HumanoidNav2PlannerNode(Node):
    def __init__(self):
        super().__init__('humanoid_nav2_planner_node')

        # Initialize balance-aware planner
        robot_params = {
            'com_height': 0.8,
            'step_length': 0.3,
            'step_width': 0.2,
            'max_ankle_angle': 0.3
        }
        self.planner = BalanceAwarePlanner(robot_params)

        # Publishers
        self.path_pub = self.create_publisher(Path, '/humanoid_planned_path', 10)
        self.footsteps_pub = self.create_publisher(MarkerArray, '/humanoid_footsteps', 10)

        # Subscribers
        self.map_sub = self.create_subscription(
            OccupancyGrid, '/map', self.map_callback, 10
        )
        self.goal_sub = self.create_subscription(
            PoseStamped, '/move_base_simple/goal', self.goal_callback, 10
        )

        # Internal state
        self.occupancy_map = None
        self.map_metadata = None

    def map_callback(self, msg):
        """Store occupancy map for path planning"""
        self.occupancy_map = np.array(msg.data).reshape(msg.info.height, msg.info.width)
        self.map_metadata = msg.info

    def goal_callback(self, msg):
        """Plan path to received goal"""
        if self.occupancy_map is None:
            self.get_logger().warn("No map available for path planning")
            return

        # Extract start and goal positions
        start_pos = np.array([0.0, 0.0])  # Current robot position (simplified)
        goal_pos = np.array([msg.pose.position.x, msg.pose.position.y])

        # Plan path
        path, footsteps = self.planner.plan_path(start_pos, goal_pos, self.occupancy_map)

        if path:
            # Publish planned path
            self.publish_path(path, msg.header)

            # Publish footsteps
            self.publish_footsteps(footsteps, msg.header)
        else:
            self.get_logger().warn("No valid path found to goal")

    def publish_path(self, path: List[np.ndarray], header):
        """Publish planned path"""
        path_msg = Path()
        path_msg.header = header

        for point in path:
            pose_stamped = PoseStamped()
            pose_stamped.header = header
            pose_stamped.pose.position.x = float(point[0])
            pose_stamped.pose.position.y = float(point[1])
            pose_stamped.pose.position.z = 0.0
            pose_stamped.pose.orientation.w = 1.0
            path_msg.poses.append(pose_stamped)

        self.path_pub.publish(path_msg)

    def publish_footsteps(self, footsteps: List[Tuple[np.ndarray, str]], header):
        """Publish footsteps visualization"""
        marker_array = MarkerArray()

        for i, (pos, foot) in enumerate(footsteps):
            marker = Marker()
            marker.header = header
            marker.ns = "footsteps"
            marker.id = i
            marker.type = Marker.CYLINDER
            marker.action = Marker.ADD

            marker.pose.position.x = float(pos[0])
            marker.pose.position.y = float(pos[1])
            marker.pose.position.z = 0.05  # Slightly above ground
            marker.pose.orientation.w = 1.0

            # Size based on foot
            marker.scale.x = 0.15  # Length
            marker.scale.y = 0.1   # Width
            marker.scale.z = 0.01  # Height

            # Color based on foot type
            if foot == 'left':
                marker.color.r = 1.0
                marker.color.g = 0.0
                marker.color.b = 0.0
            else:  # right
                marker.color.r = 0.0
                marker.color.g = 0.0
                marker.color.b = 1.0
            marker.color.a = 0.8

            marker_array.markers.append(marker)

        self.footsteps_pub.publish(marker_array)


def main(args=None):
    rclpy.init(args=args)
    node = HumanoidNav2PlannerNode()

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

## Humanoid Locomotion Controller

### Walking Pattern Generator

```python
# humanoid_locomotion_controller.py
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist, Pose, Point
from nav_msgs.msg import Path, Odometry
from sensor_msgs.msg import JointState
from std_msgs.msg import Float32, String
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.interpolate import interp1d
import math

class HumanoidWalkingController:
    """Controller for generating humanoid walking patterns"""

    def __init__(self, robot_params):
        self.robot_params = robot_params
        self.step_height = robot_params.get('step_height', 0.1)      # Height of step
        self.step_duration = robot_params.get('step_duration', 1.0)  # Duration of step
        self.com_height = robot_params.get('com_height', 0.8)       # Center of mass height
        self.stride_length = robot_params.get('stride_length', 0.4)  # Full stride length
        self.hip_width = robot_params.get('hip_width', 0.2)         # Distance between hips

        # Walking state
        self.current_foot = 'left'  # Which foot is swing foot
        self.step_phase = 0.0       # 0.0 to 1.0, phase in current step
        self.swing_foot_pos = np.array([0.0, 0.0, 0.0])  # Current swing foot position
        self.stance_foot_pos = np.array([0.0, 0.0, 0.0]) # Current stance foot position

    def generate_walking_pattern(self, linear_vel, angular_vel, dt):
        """Generate walking pattern based on desired velocity"""
        # Calculate step parameters based on desired velocity
        step_length = min(self.stride_length * 0.5, abs(linear_vel) * self.step_duration * 0.5)
        step_width = self.hip_width  # Fixed for stability

        # Calculate ZMP (Zero Moment Point) based trajectory
        com_trajectory = self.calculate_com_trajectory(linear_vel, angular_vel, dt)

        # Calculate footstep locations
        left_foot_pos, right_foot_pos = self.calculate_foot_positions(
            linear_vel, angular_vel, dt
        )

        # Generate joint trajectories for walking
        joint_commands = self.generate_joint_trajectories(
            com_trajectory, left_foot_pos, right_foot_pos, dt
        )

        return joint_commands, com_trajectory

    def calculate_com_trajectory(self, linear_vel, angular_vel, dt):
        """Calculate Center of Mass trajectory for stable walking"""
        # Simple inverted pendulum model for CoM
        # In practice, this would use more sophisticated models like Linear Inverted Pendulum
        com_pos = np.array([0.0, 0.0, self.com_height])

        # Apply velocity to CoM position
        dx = linear_vel * dt
        dy = 0  # For simplicity, no lateral movement in CoM
        dtheta = angular_vel * dt

        # Update CoM position with stability considerations
        com_pos[0] += dx * math.cos(dtheta/2) - dy * math.sin(dtheta/2)
        com_pos[1] += dx * math.sin(dtheta/2) + dy * math.cos(dtheta/2)

        return com_pos

    def calculate_foot_positions(self, linear_vel, angular_vel, dt):
        """Calculate desired foot positions for stable walking"""
        # Current stance and swing foot positions
        if self.current_foot == 'left':
            left_foot = self.swing_foot_pos
            right_foot = self.stance_foot_pos
        else:
            left_foot = self.stance_foot_pos
            right_foot = self.swing_foot_pos

        # Calculate next step position based on velocity
        step_vector = np.array([linear_vel * dt, 0.0, 0.0])

        # For angular velocity, add turning component
        if angular_vel != 0:
            turn_offset = np.array([-angular_vel * self.hip_width/2,
                                   angular_vel * self.step_duration/2, 0.0])
            step_vector += turn_offset

        # Update swing foot position for next step
        if self.current_foot == 'left':
            next_swing_pos = right_foot + step_vector
            next_stance_pos = left_foot  # Current stance stays
        else:
            next_swing_pos = left_foot + step_vector
            next_stance_pos = right_foot  # Current stance stays

        # Add step height for swing phase
        if self.step_phase < 0.5:  # Swing phase
            next_swing_pos[2] = self.step_height
        else:
            next_swing_pos[2] = 0.0

        return next_swing_pos, next_stance_pos

    def generate_joint_trajectories(self, com_pos, left_foot_pos, right_foot_pos, dt):
        """Generate joint angle trajectories for walking"""
        # This is a simplified example - real humanoid walking uses complex inverse kinematics
        # and dynamics models

        # For demonstration, return some basic joint commands
        # In practice, this would involve:
        # 1. Inverse kinematics for foot placement
        # 2. Balance control using CoM and ZMP
        # 3. Joint trajectory generation

        joint_commands = {
            'left_hip_roll': 0.0,
            'left_hip_yaw': 0.0,
            'left_hip_pitch': -0.3,  # Basic stance
            'left_knee': 0.6,        # Basic stance
            'left_ankle_pitch': -0.3,
            'left_ankle_roll': 0.0,

            'right_hip_roll': 0.0,
            'right_hip_yaw': 0.0,
            'right_hip_pitch': -0.3,
            'right_knee': 0.6,
            'right_ankle_pitch': -0.3,
            'right_ankle_roll': 0.0,

            # Upper body for balance
            'torso_pitch': 0.0,
            'torso_yaw': 0.0,
        }

        return joint_commands


class HumanoidNav2ControllerNode(Node):
    def __init__(self):
        super().__init__('humanoid_nav2_controller_node')

        # Robot parameters
        self.robot_params = {
            'step_height': 0.1,
            'step_duration': 1.0,
            'com_height': 0.8,
            'stride_length': 0.4,
            'hip_width': 0.2
        }

        # Initialize walking controller
        self.walking_controller = HumanoidWalkingController(self.robot_params)

        # Publishers
        self.joint_cmd_pub = self.create_publisher(JointState, '/joint_commands', 10)
        self.status_pub = self.create_publisher(String, '/walking_status', 10)

        # Subscribers
        self.cmd_vel_sub = self.create_subscription(
            Twist, '/cmd_vel', self.cmd_vel_callback, 10
        )
        self.odom_sub = self.create_subscription(
            Odometry, '/odom', self.odom_callback, 10
        )

        # Control timer
        self.control_timer = self.create_timer(0.05, self.control_callback)  # 20Hz

        # Internal state
        self.current_cmd_vel = Twist()
        self.current_odom = None
        self.last_time = self.get_clock().now()

    def cmd_vel_callback(self, msg):
        """Store velocity command"""
        self.current_cmd_vel = msg

    def odom_callback(self, msg):
        """Store odometry"""
        self.current_odom = msg

    def control_callback(self):
        """Main control loop"""
        current_time = self.get_clock().now()
        dt = (current_time - self.last_time).nanoseconds / 1e9
        self.last_time = current_time

        if dt > 0.1:  # Too much time has passed, use max dt
            dt = 0.1

        # Generate walking pattern based on velocity command
        joint_commands, com_trajectory = self.walking_controller.generate_walking_pattern(
            self.current_cmd_vel.linear.x,
            self.current_cmd_vel.angular.z,
            dt
        )

        # Publish joint commands
        self.publish_joint_commands(joint_commands)

        # Publish status
        status_msg = String()
        status_msg.data = f"Walking: v={self.current_cmd_vel.linear.x:.2f}, w={self.current_cmd_vel.angular.z:.2f}"
        self.status_pub.publish(status_msg)

    def publish_joint_commands(self, joint_commands):
        """Publish joint commands to robot"""
        joint_state = JointState()
        joint_state.header.stamp = self.get_clock().now().to_msg()
        joint_state.name = list(joint_commands.keys())
        joint_state.position = list(joint_commands.values())

        self.joint_cmd_pub.publish(joint_state)


def main(args=None):
    rclpy.init(args=args)
    node = HumanoidNav2ControllerNode()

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

## Integration with Perception Systems

### Perception-Guided Navigation

```python
# perception_guided_navigation.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan, PointCloud2, Image
from geometry_msgs.msg import Twist, PoseStamped
from nav_msgs.msg import Path, Odometry
from visualization_msgs.msg import MarkerArray
from std_msgs.msg import ColorRGBA
import numpy as np
from scipy.spatial.distance import cdist
from typing import List, Tuple
import message_filters

class PerceptionGuidedNavigation:
    """Navigation system that uses perception data for obstacle avoidance"""

    def __init__(self, robot_params):
        self.robot_params = robot_params
        self.safety_margin = robot_params.get('safety_margin', 0.5)
        self.max_detection_range = robot_params.get('max_detection_range', 3.0)
        self.min_passage_width = robot_params.get('min_passage_width', 0.6)

        # Navigation state
        self.global_path = []
        self.local_path = []
        self.current_goal = None
        self.obstacles = []

    def update_obstacles(self, laser_scan, pointcloud=None):
        """Update obstacle information from sensors"""
        # Process laser scan for obstacles
        if laser_scan:
            angles = np.linspace(laser_scan.angle_min, laser_scan.angle_max, len(laser_scan.ranges))
            valid_ranges = np.array(laser_scan.ranges)
            valid_ranges[valid_ranges > laser_scan.range_max] = np.inf

            # Convert to Cartesian coordinates
            x = valid_ranges * np.cos(angles)
            y = valid_ranges * np.sin(angles)

            # Filter valid points
            valid_mask = (valid_ranges < self.max_detection_range) & (valid_ranges > laser_scan.range_min)
            obstacle_points = np.column_stack((x[valid_mask], y[valid_mask]))

            self.obstacles = obstacle_points

    def replan_local_path(self, current_pose, target_pose):
        """Replan local path considering detected obstacles"""
        # Check if global path is still valid
        if not self.is_path_clear(current_pose, target_pose):
            # Need to replan local path
            local_path = self.plan_local_path_avoiding_obstacles(current_pose, target_pose)
            return local_path
        else:
            # Global path is still valid
            return self.global_path

    def is_path_clear(self, start, end):
        """Check if path between start and end is clear of obstacles"""
        # Simple line-of-sight check
        path_points = self.discretize_path(start, end, resolution=0.1)

        for point in path_points:
            # Check distance to nearest obstacle
            if len(self.obstacles) > 0:
                distances = cdist([point], self.obstacles)
                min_distance = np.min(distances)
                if min_distance < self.safety_margin:
                    return False  # Path is blocked

        return True

    def discretize_path(self, start, end, resolution=0.1):
        """Discretize path into points at given resolution"""
        direction = end - start
        distance = np.linalg.norm(direction)
        num_points = max(2, int(distance / resolution))

        points = []
        for i in range(num_points):
            t = i / (num_points - 1)
            point = start + t * direction
            points.append(point)

        return np.array(points)

    def plan_local_path_avoiding_obstacles(self, current_pose, target_pose):
        """Plan local path that avoids detected obstacles"""
        # Use Vector Field Histogram or similar local planning method
        # This is a simplified version - in practice, use more sophisticated local planners

        # For now, return a direct path if possible, or indicate need to stop
        if self.is_path_clear(current_pose[:2], target_pose[:2]):
            return [current_pose[:2], target_pose[:2]]
        else:
            # Path is blocked, need to find alternative
            return self.find_alternative_path(current_pose[:2], target_pose[:2])

    def find_alternative_path(self, current_pos, target_pos):
        """Find alternative path around obstacles"""
        # Simple potential field approach
        # Calculate repulsive forces from obstacles
        step_size = 0.1
        max_steps = 100
        current = current_pos.copy()
        path = [current.copy()]

        for step in range(max_steps):
            if np.linalg.norm(current - target_pos) < 0.2:  # Reached target
                path.append(target_pos)
                break

            # Calculate attractive force to target
            att_force = (target_pos - current) * 0.1

            # Calculate repulsive forces from obstacles
            rep_force = np.array([0.0, 0.0])
            for obs in self.obstacles:
                diff = current - obs
                dist = np.linalg.norm(diff)
                if dist < self.safety_margin and dist > 0.01:
                    rep_dir = diff / dist
                    rep_mag = (1.0/dist - 1.0/self.safety_margin) * (1.0/(dist**2))
                    rep_force += rep_dir * rep_mag

            # Combine forces
            total_force = att_force + rep_force
            total_force = total_force / (np.linalg.norm(total_force) + 1e-6)  # Normalize
            total_force = total_force * step_size  # Scale to step size

            # Update position
            current = current + total_force
            path.append(current.copy())

        return path


class PerceptionGuidedNavigationNode(Node):
    def __init__(self):
        super().__init__('perception_guided_navigation_node')

        # Initialize perception-guided navigation
        robot_params = {
            'safety_margin': 0.5,
            'max_detection_range': 3.0,
            'min_passage_width': 0.6
        }
        self.nav_system = PerceptionGuidedNavigation(robot_params)

        # Publishers
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.local_path_pub = self.create_publisher(Path, '/local_path', 10)
        self.obstacle_markers_pub = self.create_publisher(MarkerArray, '/obstacles', 10)

        # Subscribers with synchronization
        self.scan_sub = message_filters.Subscriber(self, LaserScan, '/scan')
        self.odom_sub = message_filters.Subscriber(self, Odometry, '/odom')
        self.goal_sub = message_filters.Subscriber(self, PoseStamped, '/move_base_simple/goal')

        # Time synchronizer
        self.ts = message_filters.ApproximateTimeSynchronizer(
            [self.scan_sub, self.odom_sub, self.goal_sub],
            queue_size=10,
            slop=0.2
        )
        self.ts.registerCallback(self.synchronized_callback)

        # Control timer
        self.control_timer = self.create_timer(0.1, self.control_callback)

        # Internal state
        self.current_pose = np.array([0.0, 0.0, 0.0])
        self.current_goal = np.array([0.0, 0.0])
        self.latest_scan = None
        self.replan_needed = True

    def synchronized_callback(self, scan_msg, odom_msg, goal_msg):
        """Process synchronized sensor and goal data"""
        # Update current pose
        self.current_pose = np.array([
            odom_msg.pose.pose.position.x,
            odom_msg.pose.pose.position.y,
            2 * np.arctan2(odom_msg.pose.pose.orientation.z, odom_msg.pose.pose.orientation.w)
        ])

        # Update goal
        self.current_goal = np.array([
            goal_msg.pose.position.x,
            goal_msg.pose.position.y
        ])

        # Update obstacles from scan
        self.nav_system.update_obstacles(scan_msg)

        # Mark for replanning
        self.replan_needed = True

    def control_callback(self):
        """Main navigation control loop"""
        if self.replan_needed:
            # Replan local path
            local_path = self.nav_system.replan_local_path(
                self.current_pose,
                np.append(self.current_goal, [0.0])  # Add theta
            )
            self.local_path = local_path
            self.replan_needed = False

            # Publish local path
            self.publish_local_path()

        # Generate velocity command based on local path
        cmd_vel = self.follow_local_path()
        self.cmd_vel_pub.publish(cmd_vel)

        # Publish obstacle markers
        self.publish_obstacle_markers()

    def follow_local_path(self):
        """Generate velocity command to follow local path"""
        if len(self.local_path) == 0:
            cmd_vel = Twist()
            return cmd_vel

        # Simple path following - find next waypoint
        current_pos = self.current_pose[:2]

        # Find closest point on path
        path_distances = [np.linalg.norm(current_pos - point) for point in self.local_path]
        closest_idx = np.argmin(path_distances)

        # Target is a point ahead on the path
        target_idx = min(closest_idx + 2, len(self.local_path) - 1)
        target_point = self.local_path[target_idx]

        # Calculate direction to target
        direction = target_point - current_pos
        distance_to_target = np.linalg.norm(direction)

        cmd_vel = Twist()

        if distance_to_target > 0.1:  # Need to move
            # Normalize direction
            direction_norm = direction / distance_to_target

            # Calculate desired heading
            desired_theta = np.arctan2(direction[1], direction[0])
            current_theta = self.current_pose[2]

            # Calculate angular error
            angle_error = desired_theta - current_theta
            # Normalize to [-π, π]
            while angle_error > np.pi:
                angle_error -= 2 * np.pi
            while angle_error < -np.pi:
                angle_error += 2 * np.pi

            # Set velocities
            cmd_vel.linear.x = min(0.3, distance_to_target * 1.0)  # Max 0.3 m/s
            cmd_vel.angular.z = np.clip(angle_error * 2.0, -0.5, 0.5)  # Max 0.5 rad/s
        else:
            # At target, slow down
            cmd_vel.linear.x = 0.0
            cmd_vel.angular.z = 0.0

        return cmd_vel

    def publish_local_path(self):
        """Publish local path for visualization"""
        path_msg = Path()
        path_msg.header.stamp = self.get_clock().now().to_msg()
        path_msg.header.frame_id = "map"

        for point in self.local_path:
            pose_stamped = PoseStamped()
            pose_stamped.header.frame_id = "map"
            pose_stamped.pose.position.x = float(point[0])
            pose_stamped.pose.position.y = float(point[1])
            pose_stamped.pose.position.z = 0.0
            pose_stamped.pose.orientation.w = 1.0
            path_msg.poses.append(pose_stamped)

        self.local_path_pub.publish(path_msg)

    def publish_obstacle_markers(self):
        """Publish obstacle visualization markers"""
        marker_array = MarkerArray()

        for i, obs in enumerate(self.nav_system.obstacles):
            marker = Marker()
            marker.header.stamp = self.get_clock().now().to_msg()
            marker.header.frame_id = "map"
            marker.ns = "obstacles"
            marker.id = i
            marker.type = Marker.SPHERE
            marker.action = Marker.ADD

            marker.pose.position.x = float(obs[0])
            marker.pose.position.y = float(obs[1])
            marker.pose.position.z = 0.1
            marker.pose.orientation.w = 1.0

            marker.scale.x = 0.1
            marker.scale.y = 0.1
            marker.scale.z = 0.2

            marker.color.r = 1.0
            marker.color.g = 0.0
            marker.color.b = 0.0
            marker.color.a = 0.8

            marker_array.markers.append(marker)

        self.obstacle_markers_pub.publish(marker_array)


def main(args=None):
    rclpy.init(args=args)
    node = PerceptionGuidedNavigationNode()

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

## Performance Optimization for Humanoid Navigation

### Real-time Optimization Techniques

```python
# real_time_optimization.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32, String
from geometry_msgs.msg import Twist
import time
import threading
from collections import deque
import numpy as np

class RealTimeNavigationOptimizer:
    """Optimizes navigation performance for real-time humanoid applications"""

    def __init__(self):
        self.fps_history = deque(maxlen=100)  # Keep last 100 FPS measurements
        self.processing_times = deque(maxlen=100)
        self.adaptation_enabled = True

        # Performance thresholds
        self.target_fps = 20.0  # Target 20 FPS for real-time performance
        self.min_fps = 10.0     # Minimum acceptable FPS
        self.max_processing_time = 0.05  # Max 50ms per frame

    def measure_performance(self, start_time):
        """Measure and record performance metrics"""
        processing_time = time.time() - start_time
        fps = 1.0 / processing_time if processing_time > 0 else float('inf')

        self.processing_times.append(processing_time)
        self.fps_history.append(fps)

        return fps, processing_time

    def get_performance_metrics(self):
        """Get current performance metrics"""
        if len(self.fps_history) == 0:
            return {'fps': 0.0, 'avg_fps': 0.0, 'processing_time': 0.0}

        current_fps = self.fps_history[-1] if self.fps_history else 0.0
        avg_fps = sum(self.fps_history) / len(self.fps_history)
        avg_processing = sum(self.processing_times) / len(self.processing_times) if self.processing_times else 0.0

        return {
            'fps': current_fps,
            'avg_fps': avg_fps,
            'processing_time': avg_processing,
            'min_fps': min(self.fps_history) if self.fps_history else 0.0,
            'max_fps': max(self.fps_history) if self.fps_history else 0.0
        }

    def should_adapt(self):
        """Determine if performance adaptation is needed"""
        if not self.adaptation_enabled or len(self.fps_history) < 10:
            return False

        recent_fps = list(self.fps_history)[-10:]  # Last 10 measurements
        avg_recent_fps = sum(recent_fps) / len(recent_fps)

        return avg_recent_fps < self.min_fps * 0.9  # Adapt if below 90% of minimum

    def adapt_navigation_complexity(self):
        """Adapt navigation complexity based on performance"""
        if not self.should_adapt():
            return {}

        # Reduce complexity parameters
        adaptations = {
            'local_planner_frequency': 10,  # Reduce from default 20
            'costmap_resolution': 0.1,      # Lower resolution
            'planner_frequency': 10,        # Reduce planning frequency
            'sensor_processing_rate': 5     # Process sensors less frequently
        }

        return adaptations


class OptimizedNavigationNode(Node):
    def __init__(self):
        super().__init__('optimized_navigation_node')

        # Initialize optimizer
        self.optimizer = RealTimeNavigationOptimizer()

        # Publishers
        self.fps_pub = self.create_publisher(Float32, '/navigation_fps', 10)
        self.status_pub = self.create_publisher(String, '/navigation_status', 10)
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)

        # Navigation control timer with adaptive rate
        self.nav_timer = self.create_timer(0.05, self.adaptive_navigation_callback)

        # Internal state
        self.adaptation_level = 0
        self.performance_report_timer = self.create_timer(1.0, self.report_performance)

    def adaptive_navigation_callback(self):
        """Navigation callback with performance optimization"""
        start_time = time.time()

        try:
            # Perform navigation computation
            cmd_vel = self.compute_navigation_command()

            # Publish command
            self.cmd_vel_pub.publish(cmd_vel)

        except Exception as e:
            self.get_logger().error(f"Navigation error: {e}")
            # Stop robot on error
            stop_cmd = Twist()
            self.cmd_vel_pub.publish(stop_cmd)

        # Measure and record performance
        fps, processing_time = self.optimizer.measure_performance(start_time)

        # Publish FPS
        fps_msg = Float32()
        fps_msg.data = float(fps)
        self.fps_pub.publish(fps_msg)

        # Check if adaptation is needed
        if self.optimizer.should_adapt():
            adaptations = self.optimizer.adapt_navigation_complexity()
            self.apply_adaptations(adaptations)

    def compute_navigation_command(self):
        """Compute navigation command (simplified for this example)"""
        # In a real implementation, this would call the full navigation stack
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.2  # Simple forward motion
        cmd_vel.angular.z = 0.0
        return cmd_vel

    def apply_adaptations(self, adaptations):
        """Apply performance adaptations"""
        if not adaptations:
            return

        self.adaptation_level += 1
        status_msg = String()
        status_msg.data = f"Adaptation level {self.adaptation_level}: Applied {len(adaptations)} optimizations"
        self.status_pub.publish(status_msg)

        self.get_logger().info(f"Applied adaptations: {adaptations}")

    def report_performance(self):
        """Report performance metrics"""
        metrics = self.optimizer.get_performance_metrics()

        status_msg = String()
        status_msg.data = f"FPS: {metrics['avg_fps']:.1f}, Processing: {metrics['processing_time']*1000:.1f}ms"
        self.status_pub.publish(status_msg)

        self.get_logger().info(
            f"Performance - FPS: {metrics['avg_fps']:.1f}, "
            f"Processing: {metrics['processing_time']*1000:.1f}ms, "
            f"Adaptation Level: {self.adaptation_level}"
        )


def main(args=None):
    rclpy.init(args=args)
    node = OptimizedNavigationNode()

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

## Hands-on Exercise: Complete Humanoid Navigation System

### Task: Implement a complete humanoid navigation system

Create a complete navigation system that:
1. Configures Nav2 for humanoid robot kinematics
2. Implements balance-aware path planning
3. Generates humanoid-appropriate walking patterns
4. Integrates perception for obstacle avoidance
5. Optimizes performance for real-time operation

### Implementation Steps:

1. **Configure Nav2** with humanoid-specific parameters
2. **Implement balance-aware planner** considering CoM stability
3. **Create walking controller** generating appropriate gaits
4. **Integrate perception** for dynamic obstacle avoidance
5. **Optimize performance** for real-time operation

### Launch Configuration

```xml
<!-- humanoid_navigation.launch.py -->
from launch import LaunchDescription
from launch_ros.actions import Node
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from ament_index_python.packages import get_package_share_directory
import os

def generate_launch_description():
    use_sim_time = LaunchConfiguration('use_sim_time')

    return LaunchDescription([
        # Declare launch arguments
        DeclareLaunchArgument(
            'use_sim_time',
            default_value='false',
            description='Use simulation time if true'
        ),

        # Navigation server with humanoid configuration
        Node(
            package='nav2_map_server',
            executable='map_server',
            name='map_server',
            parameters=[{'use_sim_time': use_sim_time}]
        ),

        Node(
            package='nav2_localization',
            executable='amcl',
            name='amcl',
            parameters=[os.path.join(get_package_share_directory('your_package'), 'config', 'nav2_params_humanoid.yaml')]
        ),

        Node(
            package='nav2_planner',
            executable='planner_server',
            name='planner_server',
            parameters=[os.path.join(get_package_share_directory('your_package'), 'config', 'nav2_params_humanoid.yaml')]
        ),

        Node(
            package='nav2_controller',
            executable='controller_server',
            name='controller_server',
            parameters=[os.path.join(get_package_share_directory('your_package'), 'config', 'nav2_params_humanoid.yaml')]
        ),

        Node(
            package='nav2_behaviors',
            executable='bt_navigator',
            name='bt_navigator',
            parameters=[os.path.join(get_package_share_directory('your_package'), 'config', 'nav2_params_humanoid.yaml')]
        ),

        # Custom humanoid nodes
        Node(
            package='your_package',
            executable='balance_aware_planner',
            name='balance_aware_planner',
            parameters=[{'use_sim_time': use_sim_time}]
        ),

        Node(
            package='your_package',
            executable='humanoid_locomotion_controller',
            name='humanoid_locomotion_controller',
            parameters=[{'use_sim_time': use_sim_time}]
        ),

        Node(
            package='your_package',
            executable='perception_guided_navigation',
            name='perception_guided_navigation',
            parameters=[{'use_sim_time': use_sim_time}]
        )
    ])
```

### Testing Commands:

```bash
# Launch the complete humanoid navigation system
ros2 launch your_package humanoid_navigation.launch.py

# Send navigation goal
ros2 topic pub /move_base_simple/goal geometry_msgs/PoseStamped '{header: {frame_id: "map"}, pose: {position: {x: 1.0, y: 1.0, z: 0.0}, orientation: {w: 1.0}}}'

# Monitor navigation performance
ros2 topic echo /navigation_fps
ros2 topic echo /navigation_status

# Visualize in RViz
rviz2 -d config/humanoid_navigation.rviz
```

## Summary

This chapter covered Nav2 path planning specifically adapted for humanoid robots. You learned to configure Nav2 with humanoid-specific parameters, implement balance-aware path planning, generate appropriate walking patterns, integrate perception for obstacle avoidance, and optimize performance for real-time operation. The specialized considerations for bipedal locomotion, balance constraints, and gait patterns make humanoid navigation a unique and challenging domain.

## Next Steps

In the next module, we'll explore Vision-Language-Action (VLA) systems that integrate voice commands, AI planning, and robotic execution in complete autonomous systems, building upon the navigation and perception capabilities you've developed.