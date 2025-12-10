from fastapi import FastAPI
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = FastAPI(
    title="Physical AI & Humanoid Robotics RAG API",
    description="API for RAG chatbot system that answers questions based on book content",
    version="0.1.0"
)

@app.get("/")
def read_root():
    return {"message": "Physical AI & Humanoid Robotics RAG API is running"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}

# Include API routes
from .api import rag
app.include_router(rag.router, prefix="/api/v1", tags=["rag"])

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

