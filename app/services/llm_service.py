"""
LLM Service
Handles Ollama LLM interactions
"""

import asyncio
from typing import Optional
import logging

from app.config import settings

logger = logging.getLogger(__name__)

class LLMService:
    """Handle LLM interactions with Ollama"""
    
    async def generate(
        self,
        prompt: str,
        temperature: float = 0.2,
        model: str = None
    ) -> str:
        """
        Generate response using Ollama LLM
        
        Args:
            prompt: Input prompt text
            temperature: Sampling temperature (0.0-1.0)
            model: Model name (defaults to settings.DEFAULT_MODEL)
            
        Returns:
            Generated text response
            
        Raises:
            RuntimeError: If LLM generation fails or times out
        """
        if model is None:
            model = settings.DEFAULT_MODEL
        
        try:
            import ollama
            
            # Run in executor to avoid blocking
            loop = asyncio.get_event_loop()
            response = await asyncio.wait_for(
                loop.run_in_executor(
                    None,
                    lambda: ollama.chat(
                        model=model,
                        messages=[{"role": "user", "content": prompt}],
                        options={
                            "temperature": temperature,
                            "num_gpu": settings.OLLAMA_NUM_GPU,
                            "num_thread": settings.OLLAMA_NUM_THREAD,
                            "num_ctx": settings.OLLAMA_NUM_CTX,
                            "num_predict": 1024 
                        }
                    )
                ),
                timeout=settings.LLM_TIMEOUT
            )
            
            return response["message"]["content"]
            
        except asyncio.TimeoutError:
            logger.error(f"LLM generation timed out after {settings.LLM_TIMEOUT}s")
            raise RuntimeError(f"LLM request timed out after {settings.LLM_TIMEOUT} seconds")
        except Exception as e:
            logger.error(f"LLM generation failed: {e}")
            raise RuntimeError(f"LLM error: {str(e)}")
    
    async def health_check(self) -> bool:
        """
        Check if Ollama service is available
        
        Returns:
            True if service is available, False otherwise
        """
        try:
            import ollama
            loop = asyncio.get_event_loop()
            await asyncio.wait_for(
                loop.run_in_executor(
                    None,
                    lambda: ollama.list()
                ),
                timeout=5
            )
            return True
        except Exception as e:
            logger.warning(f"Ollama health check failed: {e}")
            return False
