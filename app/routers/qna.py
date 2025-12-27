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

router = APIRouter()
logger = logging.getLogger(__name__)

QNA_PROMPT_TEMPLATE = """You are a banking domain expert assistant.

Use ONLY the documentation below to answer the question.
If the answer exists in the context, extract it clearly with bullet points.
If uncertain or not found in documentation, say "Information not available in documentation."

DOCUMENTATION CONTEXT:
{chunks}

QUESTION: {question}

Provide a clear, concise answer."""

async def get_services(request: Request):
    """Dependency injection for services"""
    indexer = request.app.state.indexer
    llm_service = LLMService()
    return indexer, llm_service

@router.post("/qna", response_model=QNAResponse)
async def general_qna(
    request_data: QNARequest,
    services = Depends(get_services)
):
    """
    Answer general questions about banking documentation
    
    Parameters:
    - **question**: User question (5-500 chars)
    - **context_limit**: Number of document chunks to retrieve (1-20)
    - **include_sources**: Whether to include source citations
    
    Returns:
    - Answer text with optional source citations and confidence rating
    """
    indexer, llm_service = services
    start_time = time.time()
    
    try:
        # Retrieve relevant chunks
        chunks = indexer.query(request_data.question, topk=request_data.context_limit)
        
        if not chunks:
            return QNAResponse(
                success=True,
                question=request_data.question,
                answer="No relevant information found in the documentation. Please upload relevant documents first.",
                sources=None,
                confidence="uncertain",
                retrieved_at=datetime.utcnow(),
                processing_time_ms=int((time.time() - start_time) * 1000)
            )
        
        # Format chunks
        formatted_chunks = "\n\n---\n\n".join([
            f"Source: {c['meta'].get('source', 'unknown')}\n{c['text'][:2000]}"
            for c in chunks
        ])
        
        # Build prompt
        prompt = QNA_PROMPT_TEMPLATE.format(
            chunks=formatted_chunks,
            question=request_data.question
        )
        
        # Generate answer
        answer_text = await llm_service.generate(
            prompt,
            temperature=settings.TEMPERATURE_QNA,
            model=settings.DEFAULT_MODEL
        )
        
        # Determine confidence
        answer_lower = answer_text.lower()
        if "not available" in answer_lower or "uncertain" in answer_lower:
            confidence = "uncertain"
        elif len(chunks) >= request_data.context_limit * 0.8:
            confidence = "high"
        elif len(chunks) >= request_data.context_limit * 0.5:
            confidence = "medium"
        else:
            confidence = "low"
        
        # Prepare sources
        sources = None
        if request_data.include_sources:
            sources = [
                {
                    "source": c['meta'].get('source', 'Unknown'),
                    "type": c['meta'].get('type', 'document'),
                    "snippet": c['text'][:150] + "..."
                }
                for c in chunks[:5]
            ]
        
        processing_time = int((time.time() - start_time) * 1000)
        
        logger.info(f"✅ QNA completed in {processing_time}ms (confidence: {confidence})")
        
        return QNAResponse(
            success=True,
            question=request_data.question,
            answer=answer_text,
            sources=sources,
            confidence=confidence,
            retrieved_at=datetime.utcnow(),
            processing_time_ms=processing_time
        )
        
    except Exception as e:
        logger.error(f"❌ QNA failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"QNA failed: {str(e)}")
