"""
Pydantic Models for Request/Response Validation
"""

from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

class QueryType(str, Enum):
    """Query type enumeration"""
    IMPACT = "impact_analysis"
    QNA = "general_qna"

# ===== Upload Models =====

class UploadResponse(BaseModel):
    """Response model for document upload"""
    success: bool
    message: str
    document_id: str
    filename: str
    file_type: str
    chunks_indexed: int
    indexed_at: datetime

class DocumentMetadata(BaseModel):
    """Metadata for indexed documents"""
    document_id: str
    filename: str
    file_type: str
    upload_date: datetime
    chunk_count: int
    file_size_bytes: int
    file_path: str

# ===== Impact Analysis Models =====

class ImpactAnalysisRequest(BaseModel):
    """Request model for impact analysis"""
    query: str = Field(..., min_length=10, max_length=500)
    transaction_id: Optional[str] = None
    module_name: Optional[str] = None
    context_limit: int = Field(default=12, ge=1, le=20)
    
    @field_validator('query')
    @classmethod
    def query_not_empty(cls, v):
        if not v.strip():
            raise ValueError('Query cannot be empty')
        return v.strip()

class ImpactAnalysisResponse(BaseModel):
    """Response model for impact analysis"""
    success: bool
    query: str
    impact_analysis: Dict[str, Any]
    affected_modules: List[str]
    confidence_score: float = Field(ge=0.0, le=1.0)
    source_chunks: List[Dict[str, str]]
    retrieved_at: datetime
    processing_time_ms: int

# ===== QNA Models =====

class QNARequest(BaseModel):
    """Request model for QNA"""
    question: str = Field(..., min_length=5, max_length=500)
    context_limit: int = Field(default=12, ge=1, le=20)
    include_sources: bool = True
    
    @field_validator('question')
    @classmethod
    def question_not_empty(cls, v):
        if not v.strip():
            raise ValueError('Question cannot be empty')
        return v.strip()

class QNAResponse(BaseModel):
    """Response model for QNA"""
    success: bool
    question: str
    answer: str
    sources: Optional[List[Dict[str, str]]] = None
    confidence: str
    retrieved_at: datetime
    processing_time_ms: int

# ===== Error Models =====

class ErrorResponse(BaseModel):
    """Standard error response"""
    success: bool = False
    error: str
    detail: Optional[str] = None
    timestamp: datetime

# ===== Document List =====

class DocumentListResponse(BaseModel):
    """Response model for document listing"""
    success: bool
    documents: List[DocumentMetadata]
    total_count: int
