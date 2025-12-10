# Quickstart Guide: Physical AI & Humanoid Robotics Book

## Overview
This guide provides a quick introduction to setting up and running the Physical AI & Humanoid Robotics educational book project, including the Docusaurus-based book and RAG chatbot system.

## Prerequisites
- Node.js 18+ for Docusaurus
- Python 3.11+ for the RAG backend
- Docker (optional, for containerized setup)
- Access to OpenAI API key
- ROS 2 Humble Hawksbill (for simulation examples)

## Repository Structure
```
project-root/
├── book/                 # Docusaurus book application
├── backend/              # FastAPI RAG backend
├── simulation-examples/  # ROS 2, Gazebo, Unity, Isaac examples
└── specs/               # Project specifications
```

## Setting Up the Docusaurus Book

### 1. Install Dependencies
```bash
cd book
npm install
```

### 2. Run Development Server
```bash
npm start
```
The book will be available at `http://localhost:3000`

### 3. Build for Production
```bash
npm build
```

## Setting Up the RAG Backend

### 1. Set Up Python Environment
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure Environment Variables
Create a `.env` file in the `backend` directory:
```env
OPENAI_API_KEY=your_openai_api_key
QDRANT_URL=your_qdrant_url
QDRANT_API_KEY=your_qdrant_api_key
NEON_DATABASE_URL=your_neon_database_url
```

### 3. Run the Backend
```bash
cd backend
uvicorn src.main:app --reload --port 8000
```
The API will be available at `http://localhost:8000`

## Running Simulation Examples

### 1. ROS 2 Examples
Make sure ROS 2 Humble is installed and sourced:
```bash
source /opt/ros/humble/setup.bash
cd simulation-examples/ros2-examples
# Follow the README.md in each example directory
```

### 2. Gazebo Integration
```bash
cd simulation-examples/gazebo-worlds
# Launch Gazebo with ROS 2 bridge
```

## Key Features

### 1. Module Structure
The book is organized into 4 progressive modules:
- **Module 1**: The Robotic Nervous System (ROS 2)
- **Module 2**: The Digital Twin (Gazebo & Unity)
- **Module 3**: The AI-Robot Brain (NVIDIA Isaac)
- **Module 4**: Vision-Language-Action (VLA)

### 2. RAG Chatbot Integration
- Query the book content using natural language
- Responses are generated only from book content (no hallucinations)
- Accessible directly from the Docusaurus interface

### 3. Hands-on Examples
- Each module includes practical exercises
- Code examples in Python and C++
- Simulation environments for testing

## API Endpoints (RAG Backend)
- `POST /api/rag/query` - Query book content
- `GET /api/rag/history/{session_id}` - Get conversation history
- `POST /api/rag/session` - Create new session
- `GET /api/rag/health` - Health check

## Development Workflow
1. Add new book content to `book/docs/` following the module structure
2. Index new content using the `/api/rag/index` endpoint
3. Test the RAG functionality with sample queries
4. Verify all examples work in the simulation environments
5. Run tests to ensure content quality and technical accuracy

## Testing
```bash
# Backend tests
cd backend
python -m pytest

# Frontend tests (when implemented)
cd book
npm test
```

## Deployment
The book is designed for GitHub Pages deployment:
1. Build the Docusaurus site with `npm build`
2. The RAG backend can be deployed to any Python hosting service
3. Update the Docusaurus config to point to your deployed RAG API