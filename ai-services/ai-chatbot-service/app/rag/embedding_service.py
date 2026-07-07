from app.config import GEMINI_EMBEDDING_MODEL
from app.gemini.gemini_client import client


class EmbeddingService:
    """
    Biến text thành vector số.

    Vector này dùng để tìm kiếm ngữ nghĩa:
    câu hỏi "tôi hủy đơn được không"
    sẽ gần nghĩa với tài liệu "khách hàng có thể hủy lịch..."
    """

    def embed_text(self, text: str) -> list[float]:
        result = client.models.embed_content(
            model=GEMINI_EMBEDDING_MODEL,
            contents=text,
        )

        return result.embeddings[0].values

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        return [self.embed_text(text) for text in texts]