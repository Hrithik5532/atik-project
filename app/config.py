"""
Configuration Management
Centralized settings using Pydantic Settings
"""

from pydantic_settings import BaseSettings
from typing import List
import os
from pathlib import Path

class Settings(BaseSettings):
    """Application settings with environment variable support"""
    
    # Application
    DEBUG: bool = False
    WORKERS: int = 4
    LOG_LEVEL: str = "INFO"
    
    # CORS
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]
    
    # File Upload
    MAX_FILE_SIZE: int = 50 * 1024 * 1024  # 50MB
    ALLOWED_EXTENSIONS: List[str] = [".docx", ".xlsx", ".xls"]
    UPLOAD_DIR: str = "storage/documents"
    TEMP_DIR: str = "storage/temp"
    
    # FAISS Index
    INDEX_DIR: str = "storage/indices"
    INDEX_PATH: str = "storage/indices/faiss_index.bin"
    META_PATH: str = "storage/indices/faiss_meta.json"
    CHUNK_TEXTS_PATH: str = "storage/indices/chunk_texts.json"
    DOC_REGISTRY_PATH: str = "storage/indices/document_registry.json"
    
    # Embedding Model
    EMBED_MODEL: str = "sentence-transformers/all-mpnet-base-v2"
    EMBED_MAX_TOKENS: int = 250
    TOPK: int = 12
    BATCH_SIZE: int = 16
    
    # LLM Settings
    DEFAULT_MODEL: str = "qwen2:1.5b"
    TEMPERATURE_IMPACT: float = 0.4
    TEMPERATURE_QNA: float = 0.3
    LLM_TIMEOUT: int = 1000
    
    # Ollama Configuration
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_NUM_GPU: int = 0
    OLLAMA_NUM_THREAD: int = 8
    OLLAMA_NUM_CTX: int = 4096
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()

# Create directories if they don't exist
for directory in [settings.UPLOAD_DIR, settings.TEMP_DIR, settings.INDEX_DIR]:
    Path(directory).mkdir(parents=True, exist_ok=True)
