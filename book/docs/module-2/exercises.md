---
sidebar_position: 5
---

# Module 2 Exercises: Digital Twin Simulation

## Exercise 1: Gazebo World Creation

### Objective
Create a complex Gazebo world with multiple humanoid robot models and realistic environments.

### Requirements
1. Create a world file with terrain, buildings, and obstacles
2. Spawn multiple humanoid robot models with different configurations
3. Add sensor-equipped objects for testing perception systems
4. Configure physics properties for realistic simulation

### Steps
1. Create a world SDF file with outdoor/indoor environment
2. Define terrain with varied elevation and textures
3. Add static and dynamic obstacles
4. Configure humanoid robot models with sensors
5. Test the world in Gazebo

### Solution Structure
```xml
<!-- custom_world.world -->
<?xml version="1.0" ?>
<sdf version="1.6">
  <world name="simulation_world">
    <!-- [Your world configuration here] -->
  </world>
</sdf>
```

### Evaluation Criteria
- World loads without errors
- Physics simulation is stable
- Robot models spawn correctly
- Sensors function properly

---

## Exercise 2: Unity-ROS Integration

### Objective
Create a Unity scene that integrates with ROS 2 for real-time robot control and visualization.

### Requirements
1. Unity scene with humanoid robot model
2. ROS TCP Connector integration
3. Real-time control from ROS nodes
4. Sensor data visualization in Unity

### Steps
1. Set up Unity Robotics Hub packages
2. Create humanoid robot model with proper joints
3. Implement ROS communication scripts
4. Test bidirectional communication
5. Add visualization for sensor data

### Solution Code Structure
```csharp
// UnityRobotController.cs
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
// [Your implementation here]
```

### Evaluation Criteria
- Unity connects to ROS successfully
- Robot responds to ROS commands
- Sensor data is published correctly
- Visualization updates in real-time

---

## Exercise 3: Multi-Sensor Simulation

### Objective
Implement synchronized simulation of multiple sensor types (LiDAR, camera, IMU) in both Gazebo and Unity.

### Requirements
1. LiDAR simulation with realistic noise and range limitations
2. Camera simulation with depth and RGB capabilities
3. IMU simulation with proper orientation and acceleration
4. Synchronization across sensor types and platforms

### Steps
1. Configure Gazebo sensor plugins for each sensor type
2. Implement Unity sensor simulators
3. Create synchronization mechanism
4. Validate sensor accuracy and timing
5. Test in complex environments

### Solution Structure
```python
# sensor_simulator.py
import rclpy
from rclpy.node import Node
# [Your multi-sensor implementation here]
```

```csharp
// UnitySensorManager.cs
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
// [Your Unity sensor implementation here]
```

### Evaluation Criteria
- All sensor types function correctly
- Data is properly synchronized
- Timing accuracy is maintained
- Cross-platform consistency

---

## Exercise 4: Sensor Fusion Implementation

### Objective
Create a ROS node that performs sensor fusion using data from multiple simulated sensors.

### Requirements
1. Subscribe to multiple sensor data streams
2. Implement fusion algorithm (e.g., Kalman filter, particle filter)
3. Publish fused sensor data
4. Provide uncertainty estimates

### Steps
1. Subscribe to LiDAR, camera, and IMU data
2. Implement sensor fusion algorithm
3. Handle timing and synchronization
4. Publish fused results
5. Test with various scenarios

### Solution Code Structure
```python
# sensor_fusion_node.py
import rclpy
from rclpy.node import Node
import numpy as np
from scipy.spatial.transform import Rotation as R
# [Your fusion implementation here]
```

### Evaluation Criteria
- Fusion algorithm processes data correctly
- Output is more accurate than individual sensors
- Timing synchronization works properly
- Uncertainty estimates are reasonable

---

## Exercise 5: Synthetic Dataset Generation

### Objective
Create a system that generates synthetic training datasets from simulation data.

### Requirements
1. Collect synchronized sensor data from simulation
2. Generate ground truth labels automatically
3. Apply data augmentation techniques
4. Output in standard dataset formats

### Steps
1. Implement data collection from simulation
2. Generate synthetic labels for objects/scenes
3. Apply realistic augmentations
4. Validate dataset quality
5. Test with simple ML model

### Solution Code Structure
```python
# dataset_generator.py
import rclpy
from rclpy.node import Node
import numpy as np
import cv2
import json
# [Your dataset generation implementation here]
```

### Evaluation Criteria
- Dataset contains synchronized multi-modal data
- Labels are accurate and comprehensive
- Augmentations improve dataset diversity
- Dataset is suitable for ML training

---

## Exercise 6: Cross-Platform Validation

### Objective
Validate that sensor simulations produce consistent results across Gazebo and Unity platforms.

### Requirements
1. Run identical scenarios in both platforms
2. Compare sensor outputs quantitatively
3. Analyze differences and similarities
4. Document findings and recommendations

### Steps
1. Create identical robot configurations for both platforms
2. Implement test scenarios (movement, sensing, etc.)
3. Record and compare sensor data
4. Calculate similarity metrics
5. Document differences and causes

### Solution Structure
```python
# validation_node.py
import rclpy
from rclpy.node import Node
import numpy as np
import matplotlib.pyplot as plt
# [Your validation implementation here]
```

### Evaluation Criteria
- Validation methodology is sound
- Differences are quantified accurately
- Results are documented clearly
- Recommendations for improvement provided

---

## Exercise 7: Advanced Simulation Features

### Objective
Implement advanced simulation features like dynamic environments, weather effects, and multi-robot scenarios.

### Requirements
1. Dynamic environment with moving obstacles
2. Weather simulation affecting sensors
3. Multi-robot coordination simulation
4. Realistic physics interactions

### Steps
1. Create dynamic objects in simulation
2. Implement weather effects (rain, fog, etc.)
3. Simulate multi-robot interactions
4. Test complex scenarios
5. Validate physics accuracy

### Solution Structure
```xml
<!-- dynamic_world.world -->
<?xml version="1.0" ?>
<sdf version="1.6">
  <world name="dynamic_world">
    <!-- [Your dynamic world configuration here] -->
  </world>
</sdf>
```

```csharp
// DynamicEnvironment.cs
using UnityEngine;
// [Your Unity dynamic environment implementation here]
```

### Evaluation Criteria
- Dynamic elements function correctly
- Weather effects impact sensors realistically
- Multi-robot scenarios work properly
- Physics interactions are stable

---

## Exercise 8: Performance Optimization

### Objective
Optimize simulation performance while maintaining accuracy for real-time operation.

### Requirements
1. Profile simulation performance bottlenecks
2. Optimize sensor simulation efficiency
3. Implement level-of-detail (LOD) techniques
4. Maintain real-time operation (30+ FPS)

### Steps
1. Profile current simulation performance
2. Identify performance bottlenecks
3. Optimize sensor simulation algorithms
4. Implement LOD for complex scenes
5. Test performance improvements

### Solution Structure
```python
# optimized_sensor_simulator.py
import rclpy
from rclpy.node import Node
import threading
# [Your optimized implementation here]
```

### Evaluation Criteria
- Performance improvements achieved
- Simulation maintains real-time operation
- Accuracy is preserved
- Optimization techniques are well-documented

---

## Solutions and Hints

### Exercise 1 Hints:
- Use Gazebo's built-in models for common objects
- Configure physics engine parameters appropriately
- Test with simple scenarios first

### Exercise 2 Hints:
- Follow Unity Robotics Hub tutorials for setup
- Use GameObject hierarchy for robot structure
- Implement error handling for network connections

### Exercise 3 Hints:
- Use message_filters for synchronization
- Consider timing differences between platforms
- Validate sensor models against real data when possible

### Exercise 4 Hints:
- Research appropriate fusion algorithms for your sensors
- Consider Extended Kalman Filter for nonlinear systems
- Validate fusion results against individual sensor data

### Exercise 5 Hints:
- Use semantic segmentation for automatic labeling
- Apply realistic noise and distortion models
- Consider domain randomization for robustness

### Exercise 6 Hints:
- Use identical initial conditions for both platforms
- Record timestamps for accurate comparison
- Statistical analysis for quantifying differences

### Exercise 7 Hints:
- Use Gazebo plugins for complex dynamic behavior
- Implement realistic sensor degradation models
- Test with challenging multi-robot scenarios

### Exercise 8 Hints:
- Profile CPU/GPU usage separately
- Optimize rendering and physics calculations
- Consider simulation stepping adjustments

---

## Learning Objectives Review

After completing these exercises, you should be able to:

1. **Simulation Environments**: Create complex Gazebo and Unity environments for robotics
2. **Sensor Simulation**: Implement realistic simulations for various sensor types
3. **Platform Integration**: Connect Unity with ROS 2 for bidirectional communication
4. **Data Synchronization**: Synchronize sensor data across multiple platforms
5. **Sensor Fusion**: Combine data from multiple sensors for improved accuracy
6. **Dataset Generation**: Create synthetic datasets for AI training
7. **Validation**: Compare and validate simulation results across platforms
8. **Performance**: Optimize simulation performance for real-time operation

These exercises provide comprehensive hands-on experience with digital twin technologies for robotics, preparing you for advanced simulation and testing scenarios in humanoid robotics development.