<!--
Sync Impact Report:
Version change: N/A (initial version) → 1.0.0
List of modified principles: N/A (initial project constitution)
Added sections: All principles and sections added for Physical AI & Humanoid Robotics project
Removed sections: N/A
Templates requiring updates:
  - .specify/templates/plan-template.md ✅ reviewed - no changes needed
  - .specify/templates/spec-template.md ✅ reviewed - no changes needed
  - .specify/templates/tasks-template.md ✅ reviewed - no changes needed
  - .claude/commands/*.md ✅ reviewed - no changes needed
Follow-up TODOs: None
-->

# Physical AI & Humanoid Robotics — Embodied Intelligence Constitution

## Core Principles

### Technical Accuracy
All content must maintain technical accuracy across robotics, AI, ROS 2, Gazebo, Isaac Sim, VLA, and RAG systems; All robotics and AI facts must reference official documentation or authoritative sources

### Clarity for Students
Content must be clear for students with intermediate programming + AI background; Writing level: Flesch-Kincaid Grade 9–12 for clear technical education

### Reproducibility
All instructions, code blocks, and setups must be verifiable and reproducible by students following only the book; Code standards: fully runnable, validated inside Claude Code execution environment

### Consistency
Maintain consistency between book content and RAG chatbot knowledge base; Content must align with Claude Code + Spec-Kit Plus workflow

### Modularity
Chapters must follow Spec-Kit's structured specification hierarchy; All modules (ROS2, Gazebo/Unity, Isaac, VLA) contain hands-on exercises + code

### Zero Hallucinations
RAG chatbot must answer strictly from book content or user-selected text with zero hallucinations in responses; Chatbot must support "answer from selected text only" mode

## Technical Standards and Constraints

Minimum 40% citations from robotics/AI research papers or vendor docs (OpenAI, ROS, NVIDIA, Unity, Gazebo); Minimum 25 sources (docs, research papers, standards); All YAML/JSON spec files must follow Spec-Kit Plus schema; Book format: Docusaurus + GitHub Pages deployment; Word count: 20,000–30,000 words total; RAG system must use OpenAI Agents / ChatKit SDK, FastAPI backend service, Neon Serverless Postgres, Qdrant Cloud Free Tier (vector DB); Chatbot must embed directly inside the published Docusaurus site via API integration

## Development Workflow

All modules (ROS2, Gazebo/Unity, Isaac, VLA) contain hands-on exercises + code; Complete book generated and deployed on GitHub Pages without errors; Spec-Kit Plus project passes all validation tasks (`sp.check`, `sp.lint`); RAG chatbot indexes full book, accurately answers user questions based only on content, supports "answer from selected text only" mode; End-of-project: working Autonomous Humanoid Capstone pipeline documented end-to-end: Voice → LLM Planning → Navigation (Nav2) → Object Identification → Manipulation; Clear instructions for running simulations using ROS 2 + Gazebo + Isaac; Entire project reproducible by a student following only the book

## Governance

Constitution supersedes all other practices; Amendments require documentation, approval, migration plan; All PRs/reviews must verify compliance; Complexity must be justified; Use .specify/memory/constitution.md for runtime development guidance; Spec-Kit Plus project passes all validation tasks (`sp.check`, `sp.lint`)

**Version**: 1.0.0 | **Ratified**: 2025-12-10 | **Last Amended**: 2025-12-10