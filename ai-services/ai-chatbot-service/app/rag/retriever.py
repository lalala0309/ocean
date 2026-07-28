from app.config import TOP_K
from app.rag.embedding_service import (
    EmbeddingService,
)
from app.rag.vector_store import (
    VectorStore,
)


class Retriever:
    """
    Nhận câu hỏi người dùng và tìm
    các đoạn tài liệu liên quan nhất.
    """

    def __init__(
        self,
        embedding_service: EmbeddingService,
        vector_store: VectorStore,
    ):
        self.embedding_service = (
            embedding_service
        )

        self.vector_store = (
            vector_store
        )

    def retrieve(
        self,
        question: str,
        top_k: int = TOP_K,
    ) -> list[dict]:
        if (
            question is None
            or not question.strip()
        ):
            return []

        safe_top_k = max(
            1,
            top_k,
        )

        query_vector = (
            self.embedding_service
            .embed_text(
                question.strip()
            )
        )

        return self.vector_store.search(
            query_vector=query_vector,
            top_k=safe_top_k,
        )