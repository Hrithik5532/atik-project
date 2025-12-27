"""
Global Error Handler Middleware
Provides consistent error responses across the API
"""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

def add_error_handlers(app: FastAPI):
    """
    Add global error handlers to FastAPI app
    
    Args:
        app: FastAPI application instance
    """
    
    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        """
        Handle Pydantic validation errors (422 status)
        
        Returns:
            Structured JSON error response with field-level details
        """
        logger.warning(f"Validation error on {request.url.path}: {exc.errors()}")
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "success": False,
                "error": "Validation Error",
                "detail": exc.errors(),
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    @app.exception_handler(ValueError)
    async def value_error_handler(request: Request, exc: ValueError):
        """
        Handle ValueError exceptions (400 status)
        
        Returns:
            Structured JSON error response
        """
        logger.error(f"ValueError on {request.url.path}: {str(exc)}")
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={
                "success": False,
                "error": "Invalid Input",
                "detail": str(exc),
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        """
        Handle all other exceptions (500 status)
        
        Returns:
            Structured JSON error response
        """
        logger.error(f"Unhandled exception on {request.url.path}: {str(exc)}", exc_info=True)
        
        # In production, hide internal error details
        detail = str(exc) if hasattr(app.state, 'indexer') else "An unexpected error occurred"
        
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "error": "Internal Server Error",
                "detail": detail,
                "timestamp": datetime.utcnow().isoformat()
            }
        )
