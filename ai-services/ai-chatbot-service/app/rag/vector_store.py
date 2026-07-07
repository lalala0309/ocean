from abc import ABC, abstractmethod


class VectorStore(ABC):
    """
    Interface chung cho vector store.

    Hiện tại implement bằng FAISS.
    Sau này muốn đổi sang Qdrant thì tạo QdrantVectorStore
    nhưng vẫn giữ các hàm:
    - build
    - search
    """

    @abstractmethod
    def build(self, chunks: list[dict], vectors: list[list[float]]) -> None:
        pass

    @abstractmethod
    def search(self, query_vector: list[float], top_k: int) -> list[dict]:
        pass