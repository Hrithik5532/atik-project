"""
QNA Router
Handles general question-answering queries
"""

from fastapi import APIRouter, Request, HTTPException, Depends
from datetime import datetime
import time
import logging

from app.models import QNARequest, QNAResponse
from app.services.llm_service import LLMService
from app.config import settings
from app.agents.main import chat_agent
router = APIRouter()
logger = logging.getLogger(__name__)



async def get_services(request: Request):
    """Dependency injection for services"""
    indexer = request.app.state.indexer
    llm_service = LLMService()
    return indexer, llm_service

@router.post("/agents")
async def agents(
    request_data: QNARequest
):
    """
    Answer general questions about banking documentation
    
    Parameters:
    - **question**: User question (5-500 chars)
    - **context_limit**: Number of document chunks to retrieve (1-20)
    - **include_sources**: Whether to include source citations
   
    """
    try:
        response = await chat_agent(request_data.question)
        return {
            "success": True,
            "message": "Agents endpoint called successfully",
            "response":response
        }
    except Exception as e:
        logger.error(f"❌ QNA failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"QNA failed: {str(e)}")
