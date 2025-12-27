"""
Document Service
Orchestrates document upload, parsing, and indexing
"""

import aiofiles
import os
from typing import Dict
from fastapi import UploadFile
import logging
from pathlib import Path

from app.parsers.docx_parser import extract_text_from_docx
from app.parsers.excel_parser import extract_from_excel
from app.services.indexer_service import IndexerService
from app.config import settings

logger = logging.getLogger(__name__)

class DocumentService:
    """Handle document upload and processing"""
    
    def __init__(self, indexer: IndexerService):
        self.indexer = indexer
    
    def _validate_file_extension(self, filename: str) -> str:
        """
        Validate file extension before processing
        
        Args:
            filename: Name of the file
            
        Returns:
            File extension
            
        Raises:
            ValueError: If file type is not supported
        """
        ext = os.path.splitext(filename)[1].lower()
        if ext not in settings.ALLOWED_EXTENSIONS:
            raise ValueError(
                f"File type {ext} not supported. Allowed: {settings.ALLOWED_EXTENSIONS}"
            )
        return ext
    
    async def process_upload(self, file: UploadFile, doc_id: str) -> Dict:
        """
        Process uploaded file and index it
        
        Args:
            file: FastAPI UploadFile object
            doc_id: Unique document identifier
            
        Returns:
            Dict with chunks_indexed, file_path, file_size
            
        Raises:
            ValueError: If file validation fails
            Exception: If processing fails
        """
        
        # Validate extension BEFORE saving
        file_ext = self._validate_file_extension(file.filename)
        
        # Generate safe file path
        safe_filename = f"{doc_id}_{Path(file.filename).name}"
        file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)
        
        file_size = 0
        
        try:
            # Save file asynchronously
            async with aiofiles.open(file_path, 'wb') as f:
                content = await file.read()
                file_size = len(content)
                await f.write(content)
            
            logger.info(f"File saved: {file_path} ({file_size} bytes)")
            
            # Parse based on file type
            if file_ext == '.docx':
                chunks = await self._parse_docx(file_path, doc_id)
            elif file_ext in ['.xlsx', '.xls']:
                chunks = await self._parse_excel(file_path, doc_id)
            else:
                raise ValueError(f"Unsupported file type: {file_ext}")
            
            # Add to index
            chunks_indexed = await self.indexer.add_documents(chunks, doc_id)
            
            return {
                'chunks_indexed': chunks_indexed,
                'file_path': file_path,
                'file_size': file_size
            }
            
        except Exception as e:
            # Cleanup file if processing failed
            if os.path.exists(file_path):
                os.remove(file_path)
                logger.warning(f"Cleaned up failed upload: {file_path}")
            raise e
    
    async def _parse_docx(self, file_path: str, doc_id: str) -> list:
        """
        Parse DOCX file asynchronously
        
        Args:
            file_path: Path to DOCX file
            doc_id: Document identifier
            
        Returns:
            List of parsed chunks
        """
        import asyncio
        loop = asyncio.get_event_loop()
        chunks = await loop.run_in_executor(
            None,
            extract_text_from_docx,
            file_path
        )
        # Add doc_id to each chunk
        for chunk in chunks:
            chunk['doc_id'] = doc_id
        return chunks
    
    async def _parse_excel(self, file_path: str, doc_id: str) -> list:
        """
        Parse Excel file asynchronously
        
        Args:
            file_path: Path to Excel file
            doc_id: Document identifier
            
        Returns:
            List of parsed chunks
        """
        import asyncio
        loop = asyncio.get_event_loop()
        chunks = await loop.run_in_executor(
            None,
            extract_from_excel,
            file_path
        )
        # Add doc_id to each chunk
        for chunk in chunks:
            chunk['doc_id'] = doc_id
        return chunks
