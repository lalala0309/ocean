from google.genai import errors
from app.config import GEMINI_MODEL
from app.gemini.gemini_client import client
from app.rag.embedding_service import EmbeddingService
from app.rag.faiss_vector_store import FaissVectorStore
from app.rag.prompt_builder import PromptBuilder
from app.rag.retriever import Retriever


class RagService:
    def __init__(self):
        self.embedding_service = EmbeddingService()
        self.vector_store = FaissVectorStore()
        self.retriever = Retriever(
            embedding_service=self.embedding_service,
            vector_store=self.vector_store,
        )
        self.prompt_builder = PromptBuilder()

    def answer(self, question: str) -> dict:
        chunks = self.retriever.retrieve(question)
        prompt = self.prompt_builder.build(question, chunks)

        try:
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=prompt,
            )
            answer = response.text

        except errors.ServerError:
            answer = (
                "Hiện tại hệ thống AI đang quá tải tạm thời. "
                "Bạn vui lòng thử lại sau ít phút nhé."
            )

        sources = [
            {
                "document_id": chunk["document_id"],
                "source": chunk["source"],
                "path": chunk["path"],
                "chunk_index": chunk["chunk_index"],
                "content": chunk["content"],
            }
            for chunk in chunks
        ]

        return {
            "answer": answer,
            "sources": sources,
        }