// @ts-check

/** @type {import("@docusaurus/plugin-content-docs").SidebarsConfig} */
const sidebars = {
  tutorialSidebar: [
    "intro",
    {
      type: "category",
      label: "Module 1: The Robotic Nervous System (ROS 2)",
      items: [
        "module-1/intro",
        "module-1/ros2-fundamentals",
        "module-1/python-robot-control",
        "module-1/urdf-models",
      ],
    },
    {
      type: "category",
      label: "Module 2: Simulation Environments (Gazebo/Unity)",
      items: [
        "module-2/intro",
        "module-2/gazebo-simulation",
        "module-2/unity-robotics",
        "module-2/simulation-reality-transfer",
      ],
    },
    {
      type: "category",
      label: "Module 3: NVIDIA Isaac and Vision Language Actions (VLA)",
      items: [
        "module-3/intro",
        "module-3/isaac-sim",
        "module-3/vla-integration",
        "module-3/vision-robot-control",
      ],
    },
    {
      type: "category",
      label: "Module 4: AI Planning and Control Systems",
      items: [
        "module-4/intro",
        "module-4/llm-integration",
        "module-4/navigation-systems",
        "module-4/object-identification",
      ],
    },
    {
      type: "category",
      label: "Capstone: Autonomous Humanoid Pipeline",
      items: [
        "capstone/intro",
        "capstone/voice-action-pipeline",
        "capstone/complete-system",
        "capstone/testing-validation",
      ],
    },
  ],
};

export default sidebars;

