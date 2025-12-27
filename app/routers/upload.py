"""
Document Upload Router
Handles file uploads and document listing
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Request, Depends
import uuid
from datetime import datetime
import os
import logging

from app.models import UploadResponse, DocumentListResponse, DocumentMetadata
from app.services.document_service import DocumentService
from app.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

async def get_document_service(request: Request):
    """Dependency injection for document service"""
    return DocumentService(request.app.state.indexer)

@router.post("/upload", response_model=UploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    doc_service: DocumentService = Depends(get_document_service)
):
    """
    Upload and automatically index a document (DOCX or Excel)
    
    Parameters:
    - **file**: Document file to upload (max 50MB, .docx/.xlsx/.xls)
    
    Returns:
    - Document metadata with indexing status
    """
    
    # Validate file size
    if file.size and file.size > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Max size: {settings.MAX_FILE_SIZE / 1024 / 1024}MB"
        )
    
    # Generate unique document ID
    doc_id = str(uuid.uuid4())
    
    try:
        # Process upload (validation happens inside service)
        result = await doc_service.process_upload(file, doc_id)
        
        logger.info(f"✅ Document uploaded: {file.filename} ({result['chunks_indexed']} chunks)")
        
        file_ext = os.path.splitext(file.filename)[1].lower()
        
        return UploadResponse(
            success=True,
            message="Document uploaded and indexed successfully",
            document_id=doc_id,
            filename=file.filename,
            file_type=file_ext,
            chunks_indexed=result['chunks_indexed'],
            indexed_at=datetime.utcnow()
        )
        
    except ValueError as ve:
        logger.warning(f"Validation error: {str(ve)}")
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"❌ Upload failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@router.get("/documents", response_model=DocumentListResponse)
async def list_documents(request: Request):
    """
    List all indexed documents
    
    Returns:
    - Array of document metadata
    """
    try:
        indexer = request.app.state.indexer
        doc_registry = indexer.doc_registry
        
        if not doc_registry:
            return DocumentListResponse(
                success=True,
                documents=[],
                total_count=0
            )
        
        documents = []
        for doc_id, info in doc_registry.items():
            # Get file stats
            file_path = os.path.join(settings.UPLOAD_DIR, os.path.basename(info['source']))
            file_size = os.path.getsize(file_path) if os.path.exists(file_path) else 0
            
            documents.append(
                DocumentMetadata(
                    document_id=doc_id,
                    filename=os.path.basename(info['source']),
                    file_type=os.path.splitext(info['source'])[1],
                    upload_date=datetime.fromisoformat(info['added_at']),
                    chunk_count=info['chunk_count'],
                    file_size_bytes=file_size,
                    file_path=info['source']
                )
            )
        
        return DocumentListResponse(
            success=True,
            documents=documents,
            total_count=len(documents)
        )
        
    except Exception as e:
        logger.error(f"❌ Failed to list documents: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
