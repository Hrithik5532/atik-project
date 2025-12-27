"""
Impact Analysis Router
Uses QNA-style answer generation (string-based, Excel-safe)
"""

from fastapi import APIRouter, Request, HTTPException, Depends
from datetime import datetime
import time
import logging

from app.services.llm_service import LLMService
from app.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

# =========================
# DEPENDENCY
# =========================

async def get_services(request: Request):
    indexer = request.app.state.indexer
    llm_service = LLMService()
    return indexer, llm_service


# =========================
# ROUTE
# =========================

@router.post("/impact-analysis")
async def impact_analysis(
    payload: dict,
    services = Depends(get_services)
):
    """
    Impact analysis using documentation evidence only.
    Returns answer as STRING (not JSON array).
    """

    indexer, llm_service = services
    query = payload.get("query")

    if not query:
        raise HTTPException(status_code=400, detail="Query is required")

    start_time = time.time()

    try:
        # -------------------------
        # 1. RETRIEVE CONTEXT (SAME AS QNA)
        # -------------------------
        chunks = indexer.query(query, topk=20)

        if not chunks:
            return {
                "success": True,
                "query": query,
                "answer": "No relevant information found in the documentation.",
                "confidence": "uncertain",
                "retrieved_at": datetime.utcnow().isoformat(),
                "processing_time_ms": int((time.time() - start_time) * 1000)
            }

        formatted_chunks = "\n\n---\n\n".join([
            f"Source: {c['meta'].get('source', 'unknown')}\n{c['text'][:2000]}"
            for c in chunks
        ])

        # -------------------------
        # 2. PROMPT (QNA-STYLE)
        # -------------------------
        prompt = f"""
You are a banking domain expert.

Using ONLY the documentation below, answer the question.
List functionalities, screens, modules, or tables that are involved or affected.
Do NOT assume impact beyond what is explicitly written.
Try to find out mapping or coonection to find impact.  
DOCUMENTATION CONTEXT:
{formatted_chunks}

QUESTION:
{query}
give response in clear ,consie and in points.
"""

        # -------------------------
        # 3. LLM CALL
        # -------------------------
        answer_text = await llm_service.generate(
            prompt,
            temperature=settings.TEMPERATURE_IMPACT,
            model=settings.DEFAULT_MODEL
        )

        # -------------------------
        # 4. CONFIDENCE (SIMPLE + RELIABLE)
        # -------------------------
        if "not available" in answer_text.lower():
            confidence = "uncertain"
        elif len(chunks) >= 8:
            confidence = "high"
        elif len(chunks) >= 4:
            confidence = "medium"
        else:
            confidence = "low"

        processing_time = int((time.time() - start_time) * 1000)

        logger.info(f"✅ Impact analysis completed in {processing_time}ms")

        return {
            "success": True,
            "query": query,
            "answer": answer_text,
            "confidence": confidence,
            "retrieved_at": datetime.utcnow().isoformat(),
            "processing_time_ms": processing_time
        }

    except Exception as e:
        logger.error(f"❌ Impact analysis failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Impact analysis failed: {str(e)}")
