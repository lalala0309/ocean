import json
from pathlib import Path

import faiss
import numpy as np

from app.config import FAISS_INDEX_PATH, CHUNKS_PATH
from app.rag.vector_store import VectorStore


class FaissVectorStore(VectorStore):
    """
    FAISS local vector store.

    Lưu ở:
    - vector_store/ocean.index: vector số
    - vector_store/chunks.json: nội dung text + metadata

    Đây là bản phù hợp cho giai đoạn 3.5.
    Sau này production có thể đổi sang Qdrant.
    """

    def __init__(
        self,
        index_path: Path = FAISS_INDEX_PATH,
        chunks_path: Path = CHUNKS_PATH,
    ):
        self.index_path = index_path
        self.chunks_path = chunks_path
        self.index = None
        self.chunks = []

        self._load_if_exists()

    def _load_if_exists(self):
        if self.index_path.exists() and self.chunks_path.exists():
            self.index = faiss.read_index(str(self.index_path))

            with open(self.chunks_path, "r", encoding="utf-8") as f:
                self.chunks = json.load(f)

    def build(self, chunks: list[dict], vectors: list[list[float]]) -> None:
        self.index_path.parent.mkdir(parents=True, exist_ok=True)

        vectors_np = np.array(vectors).astype("float32")

        if vectors_np.ndim != 2 or vectors_np.shape[0] == 0:
            raise RuntimeError("Không có vector hợp lệ để build FAISS.")

        dimension = vectors_np.shape[1]

        index = faiss.IndexFlatL2(dimension)
        index.add(vectors_np)

        faiss.write_index(index, str(self.index_path))

        with open(self.chunks_path, "w", encoding="utf-8") as f:
            json.dump(chunks, f, ensure_ascii=False, indent=2)

        self.index = index
        self.chunks = chunks

    def search(self, query_vector: list[float], top_k: int) -> list[dict]:
        if self.index is None or not self.chunks:
            raise RuntimeError(
                "Vector store chưa được build. Hãy chạy: python -m app.scripts.ingest_documents"
            )

        query_np = np.array([query_vector]).astype("float32")

        distances, indexes = self.index.search(query_np, top_k)

        results = []

        for rank, idx in enumerate(indexes[0]):
            if idx == -1:
                continue

            chunk = self.chunks[idx].copy()
            chunk["score"] = float(distances[0][rank])
            results.append(chunk)

        return results
