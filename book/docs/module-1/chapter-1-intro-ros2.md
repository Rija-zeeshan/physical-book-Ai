---
sidebar_position: 2
---

# Chapter 1: Introduction to ROS 2 Concepts

## Overview

This chapter introduces the fundamental concepts of ROS 2 (Robot Operating System 2), the middleware that serves as the nervous system for robotic applications. ROS 2 provides the communication infrastructure that allows different robotic components to work together seamlessly.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Explain the core architecture of ROS 2
2. Understand the role of DDS (Data Distribution Service) in ROS 2 communication
3. Identify the key differences between ROS 1 and ROS 2
4. Set up a basic ROS 2 development environment

## Introduction to ROS 2

ROS 2 is a flexible framework for writing robotic software. It's a collection of tools, libraries, and conventions that aim to simplify the task of creating complex and robust robotic behavior across a wide variety of robotic platforms.

### Key Features of ROS 2

- **Distributed Computing**: Multiple processes can run on different machines and communicate seamlessly
- **Language Independence**: Support for multiple programming languages (C++, Python, etc.)
- **Real-time Support**: Better real-time capabilities compared to ROS 1
- **Security**: Built-in security features for safe operation
- **Middleware Abstraction**: Uses DDS for communication, allowing for various implementations

### ROS 2 vs ROS 1

ROS 2 was developed to address the limitations of ROS 1:

- **Communication**: ROS 1 used a custom TCPROS/UDPROS system, while ROS 2 uses DDS
- **Multi-machine**: ROS 2 handles multi-machine communication more robustly
- **Real-time**: Better real-time performance in ROS 2
- **Security**: Built-in security features in ROS 2
- **OS Support**: Expanded OS support in ROS 2 (Windows, Mac, Linux)

## Core Concepts

### Nodes

A node is an executable that uses ROS to communicate with other nodes. In ROS 2, nodes are more isolated and can be run on different machines.

```python
import rclpy
from rclpy.node import Node

class MinimalNode(Node):
    def __init__(self):
        super().__init__('minimal_publisher')
        self.publisher_ = self.create_publisher(String, 'topic', 10)
        timer_period = 0.5  # seconds
        self.timer = self.create_timer(timer_period, self.timer_callback)
        self.i = 0

    def timer_callback(self):
        msg = String()
        msg.data = 'Hello World: %d' % self.i
        self.publisher_.publish(msg)
        self.get_logger().info('Publishing: "%s"' % msg.data)
        self.i += 1
```

### Topics and Messages

Topics are named buses over which nodes exchange messages. Messages are the data exchanged between nodes.

### Services

Services provide a request/response communication pattern, useful for operations that need a direct response.

### Actions

Actions are similar to services but are designed for long-running tasks with feedback and goal management.

## Hands-on Exercise: Setting up ROS 2

### Prerequisites

- Ubuntu 22.04 (Jammy) or Windows 10/11 with WSL2
- Python 3.8 or higher
- At least 4GB of RAM recommended

### Installation Steps

1. **Add the ROS 2 apt repository**:
   ```bash
   sudo apt update && sudo apt install -y curl gnupg lsb-release
   curl -sSL https://raw.githubusercontent.com/ros/rosdistro/master/ros.key | sudo gpg --dearmor -o /usr/share/keyrings/ros-archive-keyring.gpg
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/ros-archive-keyring.gpg] http://packages.ros.org/ros2/ubuntu $(source /etc/os-release && echo $UBUNTU_CODENAME) main" | sudo tee /etc/apt/sources.list.d/ros2.list > /dev/null
   ```

2. **Install ROS 2 packages**:
   ```bash
   sudo apt update
   sudo apt install ros-humble-desktop
   ```

3. **Environment setup**:
   ```bash
   source /opt/ros/humble/setup.bash
   ```

### Verification

Test the installation by running the talker/listener example:

```bash
# Terminal 1
source /opt/ros/humble/setup.bash
ros2 run demo_nodes_cpp talker

# Terminal 2
source /opt/ros/humble/setup.bash
ros2 run demo_nodes_py listener
```

## Summary

This chapter introduced you to the core concepts of ROS 2, the communication middleware that connects all components of a robotic system. You learned about nodes, topics, services, and actions - the fundamental building blocks of ROS 2 applications. In the next chapter, we'll dive deeper into ROS 2 concepts and practical implementations.

## Next Steps

In the next chapter, we'll explore more advanced ROS 2 concepts and implement practical examples that demonstrate the communication patterns between different nodes.