"""
FastAPI Application Entry Point
Production-ready LLM-powered document QA system
"""

from app.config import settings
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
from contextlib import asynccontextmanager
import logging
import sys
from datetime import datetime

from app.routers import upload, impact_analysis, qna, agents
from app.middleware.error_handler import add_error_handlers
from app.services.indexer_service import IndexerService
from app.config import settings


# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('app.log')
    ]
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle management"""
    # Startup
    logger.info("🚀 Starting LLM Backend API...")
    logger.info(f"Using LLM model: {settings.DEFAULT_MODEL}")
    # Initialize indexer service
    app.state.indexer = IndexerService()
    
    # Load existing index if available
    try:
        await app.state.indexer.load_index()
        logger.info("✅ Loaded existing FAISS index")
    except Exception as e:
        logger.warning(f"⚠️ No existing index found: {e}")
    
    # Validate Ollama connection
    try:
        from app.services.llm_service import LLMService
        llm = LLMService()
        await llm.health_check()
        logger.info("✅ Ollama service is available")
    except Exception as e:
        logger.error(f"❌ Ollama service unavailable: {e}")
        logger.error("Please start Ollama: ollama serve")
    
    yield
    
    # Shutdown
    logger.info("🛑 Shutting down LLM Backend API...")
    try:
        await app.state.indexer.save_index()
        logger.info("✅ Index saved successfully")
    except Exception as e:
        logger.error(f"❌ Failed to save index: {e}")

# Initialize FastAPI
app = FastAPI(
    title="LLM Document QA Backend",
    description="Production-ready RAG system for banking document analysis",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)

# Add error handlers
add_error_handlers(app)

# Include routers
app.include_router(upload.router, prefix="/api/v1", tags=["Documents"])
app.include_router(impact_analysis.router, prefix="/api/v1", tags=["Impact Analysis"])
app.include_router(qna.router, prefix="/api/v1", tags=["QNA"])
app.include_router(agents.router,prefix="/app/v1",tags=["agent"])
@app.get("/api/v1/health")
async def health_check():
    """Health check endpoint for load balancers"""
    from app.services.llm_service import LLMService
    
    ollama_status = "operational"
    try:
        llm = LLMService()
        await llm.health_check()
    except Exception:
        ollama_status = "unavailable"
    # inside lifespan in app/main.py after LLMService health check
    
    return {
        "status": "healthy",
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat(),
        
        "services": {
    "indexer": "operational",
    "llm": {
        "status": ollama_status,
        "model": settings.DEFAULT_MODEL
            }
        }

    }

    


@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "message": "LLM Document QA API",
        "version": "1.0.0",
        "docs": "/api/docs",
        "health": "/api/v1/health"
    }

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
        workers=1 if settings.DEBUG else settings.WORKERS
    )
