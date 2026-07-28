from app.llm.exceptions import (
    AllLlmProvidersFailed,
)
from app.llm.factory import (
    llm_router,
)
from app.rag.embedding_service import (
    EmbeddingService,
)
from app.rag.faiss_vector_store import (
    FaissVectorStore,
)
from app.rag.prompt_builder import (
    PromptBuilder,
)
from app.rag.retriever import (
    Retriever,
)


class RagService:
    def __init__(self):
        self.embedding_service = (
            EmbeddingService()
        )

        self.vector_store = (
            FaissVectorStore()
        )

        self.retriever = Retriever(
            embedding_service=(
                self.embedding_service
            ),
            vector_store=(
                self.vector_store
            ),
        )

        self.prompt_builder = (
            PromptBuilder()
        )

    def answer(
        self,
        question: str,
    ) -> dict:
        if (
            question is None
            or not question.strip()
        ):
            return {
                "answer": (
                    "Bạn vui lòng nhập nội dung "
                    "cần hỏi."
                ),
                "sources": [],
            }

        safe_question = (
            question.strip()
        )

        try:
            chunks = self.retriever.retrieve(
                safe_question
            )

        except Exception as exception:
            print(
                "RAG RETRIEVAL ERROR:",
                type(exception).__name__,
                str(exception),
            )

            return {
                "answer": (
                    "Hiện tại mình chưa thể tìm kiếm "
                    "trong tài liệu Ocean. "
                    "Bạn vui lòng thử lại sau nhé."
                ),
                "sources": [],
            }

        if not chunks:
            return {
                "answer": (
                    "Mình chưa có thông tin này "
                    "trong tài liệu Ocean."
                ),
                "sources": [],
            }

        prompt = self.prompt_builder.build(
            safe_question,
            chunks,
        )

        try:
            answer = (
                llm_router.generate_text(
                    prompt
                )
            )

        except AllLlmProvidersFailed as exception:
            print(
                "RAG ALL LLM PROVIDERS FAILED:",
                str(exception),
            )

            answer = (
                "Hiện tại cả hai hệ thống AI "
                "đều chưa phản hồi. "
                "Bạn vui lòng thử lại sau ít phút nhé."
            )

        except Exception as exception:
            print(
                "RAG GENERATION ERROR:",
                type(exception).__name__,
                str(exception),
            )

            answer = (
                "Hiện tại hệ thống AI đang gặp lỗi "
                "tạm thời. Bạn vui lòng thử lại sau nhé."
            )

        sources = [
            {
                "document_id":
                    chunk["document_id"],

                "source":
                    chunk["source"],

                "path":
                    chunk["path"],

                "chunk_index":
                    chunk["chunk_index"],

                "content":
                    chunk["content"],
            }
            for chunk in chunks
        ]

        return {
            "answer": answer,
            "sources": sources,
        }