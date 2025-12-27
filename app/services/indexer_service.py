"""
FAISS Indexer Service
Manages vector embeddings and semantic + identifier search
"""

# from sentence_transformers import SentenceTransformer
# import faiss
import numpy as np
import json
import os
import asyncio
import logging
from typing import List, Dict
from datetime import datetime
import re

from app.config import settings

logger = logging.getLogger(__name__)


class IndexerService:
    """
    Enhanced indexer with incremental updates and persistence
    Supports:
    - Exact identifier match (Excel / structured data)
    - Semantic FAISS search (context expansion)
    """

    def __init__(self):
        self.model = None
        self.index = None
        self.meta = []
        self.texts = []
        self.doc_registry = {}
        self._lock = asyncio.Lock()

    # -------------------------
    # EMBEDDING MODEL
    # -------------------------
    def _load_model(self):
        if self.model is None:
            logger.info(f"Loading embedding model: {settings.EMBED_MODEL}")
            self.model = SentenceTransformer(settings.EMBED_MODEL)
        return self.model

    async def _embed(self, texts: List[str]) -> np.ndarray:
        model = self._load_model()
        loop = asyncio.get_event_loop()

        embeddings = await loop.run_in_executor(
            None,
            lambda: model.encode(
                texts,
                batch_size=settings.BATCH_SIZE,
                show_progress_bar=False,
                convert_to_numpy=True,
                normalize_embeddings=True
            )
        )
        return embeddings

    # -------------------------
    # INDEX BUILD / UPDATE
    # -------------------------
    async def build_index(self, docs: List[Dict]):
        async with self._lock:
            texts = [d["text"] for d in docs if d.get("text")]

            if not texts:
                raise ValueError("No documents provided to index")

            logger.info(f"Building index for {len(texts)} chunks")
            embeddings = await self._embed(texts)

            dim = embeddings.shape[1]
            self.index = faiss.IndexFlatIP(dim)
            self.index.add(embeddings.astype(np.float32))

            self.texts = texts
            self.meta = [
                {
                    "source": d.get("source", ""),
                    "type": d.get("type", ""),
                    "doc_id": d.get("doc_id", "")
                }
                for d in docs
            ]

            await self.save_index()
            logger.info("✅ Index built successfully")

    async def add_documents(self, docs: List[Dict], doc_id: str) -> int:
        async with self._lock:
            texts = [d["text"] for d in docs if d.get("text")]

            if not texts:
                return 0

            for d in docs:
                d["doc_id"] = doc_id

            embeddings = await self._embed(texts)

            if self.index is None:
                dim = embeddings.shape[1]
                self.index = faiss.IndexFlatIP(dim)

            self.index.add(embeddings.astype(np.float32))

            self.texts.extend(texts)
            self.meta.extend([
                {
                    "source": d.get("source", ""),
                    "type": d.get("type", ""),
                    "doc_id": doc_id
                }
                for d in docs
            ])

            self.doc_registry[doc_id] = {
                "chunk_count": len(texts),
                "added_at": datetime.utcnow().isoformat(),
                "source": docs[0].get("source", "") if docs else ""
            }

            await self.save_index()
            logger.info(f"✅ Added {len(texts)} chunks (Total: {len(self.texts)})")

            return len(texts)

    # -------------------------
    # PERSISTENCE
    # -------------------------
    async def save_index(self):
        if self.index is None:
            return

        loop = asyncio.get_event_loop()
        await loop.run_in_executor(
            None,
            lambda: faiss.write_index(self.index, settings.INDEX_PATH)
        )

        with open(settings.META_PATH, "w", encoding="utf-8") as f:
            json.dump(self.meta, f, indent=2, ensure_ascii=False)

        with open(settings.CHUNK_TEXTS_PATH, "w", encoding="utf-8") as f:
            json.dump(self.texts, f, indent=2, ensure_ascii=False)

        with open(settings.DOC_REGISTRY_PATH, "w", encoding="utf-8") as f:
            json.dump(self.doc_registry, f, indent=2, ensure_ascii=False)

    async def load_index(self):
        if not all(os.path.exists(p) for p in [
            settings.INDEX_PATH,
            settings.META_PATH,
            settings.CHUNK_TEXTS_PATH
        ]):
            raise RuntimeError("Index files not found")

        loop = asyncio.get_event_loop()
        self.index = await loop.run_in_executor(
            None,
            lambda: faiss.read_index(settings.INDEX_PATH)
        )

        with open(settings.META_PATH, "r", encoding="utf-8") as f:
            self.meta = json.load(f)

        with open(settings.CHUNK_TEXTS_PATH, "r", encoding="utf-8") as f:
            self.texts = json.load(f)

        if os.path.exists(settings.DOC_REGISTRY_PATH):
            with open(settings.DOC_REGISTRY_PATH, "r", encoding="utf-8") as f:
                self.doc_registry = json.load(f)

        logger.info(f"✅ Loaded index with {len(self.texts)} chunks")

    # -------------------------
    # HYBRID QUERY (FIXED)
    # -------------------------
    def query(self, query_text: str, topk: int = 12) -> List[Dict]:
        """
        Hybrid retrieval:
        1. Exact identifier match (screen numbers, txn ids) – REQUIRED for Excel
        2. Semantic FAISS search – context expansion
        """

        if self.index is None or not self.texts:
            return []

        hits: List[Dict] = []

        # ---- 1. Identifier match (Excel-safe) ----
        match = re.search(r"\b(\d{4,})\b", query_text)
        identifier = match.group(1) if match else None

        if identifier:
            for i, text in enumerate(self.texts):
                if identifier in text:
                    hits.append({
                        "text": text,
                        "meta": self.meta[i]
                    })

        # ---- 2. Semantic search (FAISS) ----
        model = self._load_model()
        q_emb = model.encode(
            [query_text],
            convert_to_numpy=True,
            normalize_embeddings=True
        )

        D, I = self.index.search(
            q_emb.astype(np.float32),
            k=min(topk, len(self.texts))
        )

        for idx in I[0]:
            if idx == -1 or idx >= len(self.texts):
                continue

            hit = {
                "text": self.texts[idx],
                "meta": self.meta[idx]
            }

            if hit not in hits:
                hits.append(hit)

        return hits[:topk]

    # -------------------------
    # DOCUMENT LISTING
    # -------------------------
    def get_documents(self) -> List[Dict]:
        return list(self.doc_registry.values())
