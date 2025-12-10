#!/usr/bin/env python3

"""
Gazebo Launcher Script
This script launches Gazebo with a specified world file and spawns a robot model.
"""

import sys
import os
import subprocess
import time
import argparse


def launch_gazebo_with_robot(world_file_path, robot_urdf_path, robot_name="humanoid_robot"):
    """
    Launch Gazebo with the specified world and spawn the robot model.

    Args:
        world_file_path (str): Path to the Gazebo world file
        robot_urdf_path (str): Path to the robot URDF file
        robot_name (str): Name to give the robot in Gazebo
    """
    try:
        # Check if world file exists
        if not os.path.exists(world_file_path):
            print(f"Error: World file does not exist at {world_file_path}")
            return False

        # Check if URDF file exists
        if not os.path.exists(robot_urdf_path):
            print(f"Error: URDF file does not exist at {robot_urdf_path}")
            return False

        print(f"Launching Gazebo with world: {world_file_path}")
        print(f"Using robot model: {robot_urdf_path}")

        # Read the URDF file content
        with open(robot_urdf_path, 'r') as urdf_file:
            urdf_content = urdf_file.read()

        # Launch Gazebo with the world file
        gazebo_process = subprocess.Popen([
            'gazebo',
            world_file_path,
            '-u'  # Start paused
        ])

        # Wait a moment for Gazebo to start
        time.sleep(3)

        # In a real implementation, we would spawn the robot using ROS 2 services
        # For this example, we'll just print what would happen
        print(f"Robot {robot_name} would be spawned in Gazebo using the URDF model")

        print("Gazebo launched successfully!")
        print("Press Ctrl+C to stop the simulation")

        # Keep the process running
        try:
            gazebo_process.wait()
        except KeyboardInterrupt:
            print("\nShutting down Gazebo...")
            gazebo_process.terminate()
            gazebo_process.wait()
            print("Gazebo stopped.")

        return True

    except Exception as e:
        print(f"Error launching Gazebo: {str(e)}")
        return False


def main():
    parser = argparse.ArgumentParser(description='Launch Gazebo with a robot model')
    parser.add_argument('--world', type=str, required=True,
                       help='Path to the Gazebo world file')
    parser.add_argument('--robot', type=str, required=True,
                       help='Path to the robot URDF file')
    parser.add_argument('--name', type=str, default='humanoid_robot',
                       help='Name for the robot in Gazebo (default: humanoid_robot)')

    args = parser.parse_args()

    success = launch_gazebo_with_robot(args.world, args.robot, args.name)

    if not success:
        print("Failed to launch Gazebo simulation")
        sys.exit(1)
    else:
        print("Gazebo simulation completed successfully")


if __name__ == '__main__':
    main()