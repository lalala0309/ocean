import json
from pathlib import Path

import faiss
import numpy as np

from app.config import (
    CHUNKS_PATH,
    FAISS_INDEX_PATH,
    VECTOR_METADATA_PATH,
)
from app.rag.vector_store import VectorStore


class FaissVectorStore(
    VectorStore
):
    """
    FAISS local vector store.

    Sử dụng cosine similarity bằng cách:
    - chuẩn hóa vector L2;
    - dùng IndexFlatIP.

    Sau chuẩn hóa:
    inner product tương đương cosine similarity.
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

    def _load_if_exists(
        self,
    ) -> None:
        if (
            not self.index_path.exists()
            or not self.chunks_path.exists()
        ):
            return

        self.index = faiss.read_index(
            str(self.index_path)
        )

        with self.chunks_path.open(
            "r",
            encoding="utf-8",
        ) as file:
            self.chunks = json.load(
                file
            )

        if (
            self.index.ntotal
            != len(self.chunks)
        ):
            raise RuntimeError(
                "FAISS index và chunks.json "
                "không cùng số lượng dữ liệu. "
                "Hãy ingest lại tài liệu."
            )

    def build(
        self,
        chunks: list[dict],
        vectors: list[list[float]],
    ) -> None:
        if not chunks:
            raise RuntimeError(
                "Không có chunks để build FAISS."
            )

        if not vectors:
            raise RuntimeError(
                "Không có vectors để build FAISS."
            )

        if len(chunks) != len(vectors):
            raise RuntimeError(
                "Số chunks không bằng số vectors."
            )

        self.index_path.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        vectors_np = np.asarray(
            vectors,
            dtype="float32",
        )

        if vectors_np.ndim != 2:
            raise RuntimeError(
                "Vector phải là ma trận hai chiều."
            )

        if vectors_np.shape[0] == 0:
            raise RuntimeError(
                "Không có vector hợp lệ."
            )

        if vectors_np.shape[1] == 0:
            raise RuntimeError(
                "Vector có dimension bằng 0."
            )

        if not np.isfinite(
            vectors_np
        ).all():
            raise RuntimeError(
                "Vector chứa NaN hoặc Infinity."
            )

        faiss.normalize_L2(
            vectors_np
        )

        dimension = (
            vectors_np.shape[1]
        )

        index = faiss.IndexFlatIP(
            dimension
        )

        index.add(
            vectors_np
        )

        faiss.write_index(
            index,
            str(self.index_path),
        )

        with self.chunks_path.open(
            "w",
            encoding="utf-8",
        ) as file:
            json.dump(
                chunks,
                file,
                ensure_ascii=False,
                indent=2,
            )

        self.index = index
        self.chunks = chunks

    def search(
        self,
        query_vector: list[float],
        top_k: int,
    ) -> list[dict]:
        if self.index is None:
            raise RuntimeError(
                "FAISS chưa được build. "
                "Hãy chạy: "
                "python -m app.scripts.ingest_documents"
            )

        if not self.chunks:
            raise RuntimeError(
                "chunks.json chưa có dữ liệu."
            )

        if not query_vector:
            raise ValueError(
                "query_vector không được để trống."
            )

        safe_top_k = max(
            1,
            min(
                top_k,
                len(self.chunks),
            ),
        )

        query_np = np.asarray(
            [query_vector],
            dtype="float32",
        )

        if query_np.ndim != 2:
            raise RuntimeError(
                "Query vector không hợp lệ."
            )

        if (
            query_np.shape[1]
            != self.index.d
        ):
            metadata_text = ""

            if VECTOR_METADATA_PATH.exists():
                metadata_text = (
                    "\nThông tin index hiện tại:\n"
                    + VECTOR_METADATA_PATH.read_text(
                        encoding="utf-8"
                    )
                )

            raise RuntimeError(
                "Dimension query embedding không khớp "
                "với FAISS index. "
                "Có thể bạn đã đổi embedding provider "
                "nhưng chưa ingest lại."
                + metadata_text
            )

        if not np.isfinite(
            query_np
        ).all():
            raise RuntimeError(
                "Query vector chứa NaN hoặc Infinity."
            )

        faiss.normalize_L2(
            query_np
        )

        scores, indexes = (
            self.index.search(
                query_np,
                safe_top_k,
            )
        )

        results = []

        for rank, index_value in enumerate(
            indexes[0]
        ):
            if index_value == -1:
                continue

            safe_index = int(
                index_value
            )

            if (
                safe_index < 0
                or safe_index
                >= len(self.chunks)
            ):
                continue

            chunk = self.chunks[
                safe_index
            ].copy()

            chunk["score"] = float(
                scores[0][rank]
            )

            results.append(
                chunk
            )

        return results