---
sidebar_position: 2
---

# Chapter 1: Gazebo Simulation Basics

## Overview

Gazebo is a powerful physics-based simulation environment that allows robotics developers to test algorithms, robot designs, and scenarios without the need for physical hardware. In this chapter, you'll learn the fundamentals of Gazebo, including how to set up physics-accurate worlds, configure collision models, and work with joints for realistic robot simulation.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Set up and configure a physics-accurate Gazebo world
2. Understand and implement collision models for robots
3. Configure joints with realistic physics properties
4. Launch Gazebo simulations with custom environments

## Introduction to Gazebo

Gazebo is a 3D dynamic simulator with the ability to accurately and efficiently simulate populations of robots in complex indoor and outdoor environments. It provides:
- A rich set of physics engines (ODE, Bullet, Simbody)
- High-quality graphics rendering
- Support for various sensors (LiDAR, cameras, IMUs)
- Integration with ROS/ROS 2

The physics engine in Gazebo handles complex calculations for:
- Gravity and forces
- Collision detection and response
- Joint constraints and dynamics
- Friction and contact properties

## Setting Up a Basic World

### World File Structure

Gazebo worlds are defined using SDF (Simulation Description Format), an XML-based format. Here's the basic structure of a Gazebo world:

```xml
<?xml version="1.0" ?>
<sdf version="1.6">
  <world name="my_world">
    <!-- World elements go here -->
  </world>
</sdf>
```

### Essential World Components

A basic Gazebo world contains several key elements:

1. **Physics Engine**: Configures the simulation parameters
2. **Models**: Physical objects in the world
3. **Lights**: Illumination sources
4. **Environment**: Ground plane, sky, etc.

Here's an example of a basic world configuration:

```xml
<?xml version="1.0" ?>
<sdf version="1.6">
  <world name="basic_world">
    <!-- Include ground plane -->
    <include>
      <uri>model://ground_plane</uri>
    </include>

    <!-- Include sun -->
    <include>
      <uri>model://sun</uri>
    </include>

    <!-- Physics engine configuration -->
    <physics name="1ms" type="ode">
      <max_step_size>0.001</max_step_size>
      <real_time_factor>1.0</real_time_factor>
      <real_time_update_rate>1000.0</real_time_update_rate>
      <gravity>0 0 -9.8</gravity>
    </physics>

    <!-- Add your models here -->
  </world>
</sdf>
```

## Physics Configuration

### Time and Real-time Settings

The physics configuration determines how the simulation behaves in terms of time:

- **max_step_size**: Maximum time step for the physics engine (typically 0.001 seconds)
- **real_time_factor**: How fast the simulation runs relative to real time (1.0 = real-time)
- **real_time_update_rate**: How often the physics engine updates per second

### Gravity Settings

Gravity is typically set to Earth's gravity: `0 0 -9.8` (m/s²)

## Collision Models

Collision models define how objects interact physically in the simulation. They are separate from visual models to optimize performance.

### Basic Collision Shapes

Gazebo supports several basic collision shapes:
- Box: `<box><size>1 1 1</size></box>`
- Sphere: `<sphere><radius>0.5</radius></sphere>`
- Cylinder: `<cylinder><length>1.0</length><radius>0.5</radius></cylinder>`

### Collision Properties

Collision models can include properties like:
- Surface friction
- Bounce parameters
- Contact properties

## Joints and Kinematics

Joints connect links and define their motion constraints. Common joint types include:

1. **Revolute**: Rotational motion around a single axis
2. **Prismatic**: Linear motion along a single axis
3. **Fixed**: No relative motion between links
4. **Continuous**: Rotational motion without limits
5. **Floating**: 6 degrees of freedom

### Joint Configuration

A typical joint configuration includes:
- Parent and child links
- Joint type
- Axis of rotation/translation
- Joint limits (for revolute and prismatic joints)
- Safety controllers

## Hands-on Exercise: Creating Your First Gazebo World

Let's create a simple world with a basic humanoid robot model. We'll build upon the world file we examined earlier.

### Step 1: Create the World File

Create a file called `simple-world.world` with the following content:

```xml
<?xml version="1.0" ?>
<sdf version="1.6">
  <world name="simple_world">
    <!-- Include standard models -->
    <include>
      <uri>model://ground_plane</uri>
    </include>
    <include>
      <uri>model://sun</uri>
    </include>

    <!-- Physics configuration -->
    <physics name="default" type="ode">
      <max_step_size>0.001</max_step_size>
      <real_time_factor>1.0</real_time_factor>
      <gravity>0 0 -9.8</gravity>
    </physics>

    <!-- Add a simple box obstacle -->
    <model name="obstacle">
      <pose>2 0 0.5 0 0 0</pose>
      <link name="box_link">
        <collision name="box_collision">
          <geometry>
            <box>
              <size>1 1 1</size>
            </box>
          </geometry>
        </collision>
        <visual name="box_visual">
          <geometry>
            <box>
              <size>1 1 1</size>
            </box>
          </geometry>
          <material>
            <ambient>1 0 0 1</ambient>
            <diffuse>1 0 0 1</diffuse>
          </material>
        </visual>
        <inertial>
          <mass>1.0</mass>
          <inertia ixx="0.1667" ixy="0.0" ixz="0.0" iyy="0.1667" iyz="0.0" izz="0.1667"/>
        </inertial>
      </link>
    </model>
  </world>
</sdf>
```

### Step 2: Launch the World

To launch your world, use the following command:

```bash
gazebo simple-world.world
```

### Step 3: Verify Physics

Test the physics by:
1. Adding a sphere model to the world
2. Observing how it falls with gravity
3. Watching how it interacts with the obstacle

## Troubleshooting Common Issues

### Physics Issues
- **Objects falling through surfaces**: Check collision geometry and surface properties
- **Unrealistic bouncing**: Adjust damping and restitution coefficients
- **Simulation instability**: Reduce time step size or adjust solver parameters

### Performance Issues
- **Slow simulation**: Simplify collision geometry or reduce update rates
- **High CPU usage**: Optimize models and reduce unnecessary complexity

## Summary

In this chapter, you've learned the fundamentals of Gazebo simulation:
- How to structure a basic world file using SDF
- How to configure physics parameters for realistic simulation
- How to define collision models for accurate physics interactions
- How to set up joints for robot kinematics

These foundational skills will be essential as we move on to more advanced topics in Unity simulation and sensor integration.

## Next Steps

In the next chapter, we'll explore how to create high-fidelity rendering environments in Unity and how to integrate them with your Gazebo physics simulations.
