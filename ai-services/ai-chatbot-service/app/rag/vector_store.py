from abc import ABC
from abc import abstractmethod


class VectorStore(ABC):
    """
    Interface chung cho vector store.

    Có thể triển khai bằng:
    - FAISS;
    - Qdrant;
    - Pinecone;
    - Weaviate.
    """

    @abstractmethod
    def build(
        self,
        chunks: list[dict],
        vectors: list[list[float]],
    ) -> None:
        raise NotImplementedError

    @abstractmethod
    def search(
        self,
        query_vector: list[float],
        top_k: int,
    ) -> list[dict]:
        raise NotImplementedError