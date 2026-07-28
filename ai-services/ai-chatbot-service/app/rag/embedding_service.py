from google import genai
from openai import OpenAI

from app.config import (
    EMBEDDING_PROVIDER,
    GEMINI_API_KEY,
    GEMINI_EMBEDDING_MODEL,
    QWEN_API_KEY,
    QWEN_BASE_URL,
    QWEN_EMBEDDING_DIMENSIONS,
    QWEN_EMBEDDING_MODEL,
)


class EmbeddingService:
    """
    Biến text thành vector.

    Embedding provider được cố định bằng:
    EMBEDDING_PROVIDER.

    Không fallback Gemini <-> Qwen khi search vì:
    - hai model có thể khác số chiều;
    - ngay cả khi cùng số chiều, không gian vector
      vẫn không tương thích;
    - vector tài liệu và câu hỏi phải được tạo
      bởi cùng provider/model.
    """

    def __init__(self):
        self.provider = (
            EMBEDDING_PROVIDER
        )

        self.gemini_client = None
        self.qwen_client = None

        if self.provider == "gemini":
            self.gemini_client = (
                genai.Client(
                    api_key=GEMINI_API_KEY
                )
            )

        elif self.provider == "qwen":
            self.qwen_client = OpenAI(
                api_key=QWEN_API_KEY,
                base_url=(
                    QWEN_BASE_URL.rstrip("/")
                ),
                timeout=45.0,
                max_retries=1,
            )

        else:
            raise RuntimeError(
                "Embedding provider không hợp lệ: "
                f"{self.provider}"
            )

    @property
    def model_name(self) -> str:
        if self.provider == "gemini":
            return GEMINI_EMBEDDING_MODEL

        return QWEN_EMBEDDING_MODEL

    @property
    def dimensions(self) -> int | None:
        if self.provider == "qwen":
            return (
                QWEN_EMBEDDING_DIMENSIONS
            )

        return None

    def embed_text(
        self,
        text: str,
    ) -> list[float]:
        if text is None or not text.strip():
            raise ValueError(
                "Text embedding không được để trống."
            )

        vectors = self.embed_texts(
            [text]
        )

        if not vectors:
            raise RuntimeError(
                "Embedding service không trả vector."
            )

        return vectors[0]

    def embed_texts(
        self,
        texts: list[str],
    ) -> list[list[float]]:
        if not texts:
            return []

        safe_texts = []

        for text in texts:
            if not isinstance(text, str):
                continue

            normalized = text.strip()

            if not normalized:
                continue

            safe_texts.append(
                normalized
            )

        if not safe_texts:
            return []

        if self.provider == "gemini":
            return [
                self._embed_gemini(text)
                for text in safe_texts
            ]

        return self._embed_qwen(
            safe_texts
        )

    def _embed_gemini(
        self,
        text: str,
    ) -> list[float]:
        result = (
            self.gemini_client
            .models
            .embed_content(
                model=(
                    GEMINI_EMBEDDING_MODEL
                ),
                contents=text,
            )
        )

        if (
            result.embeddings is None
            or len(result.embeddings) == 0
        ):
            raise RuntimeError(
                "Gemini embedding trả danh sách rỗng."
            )

        values = (
            result.embeddings[0].values
        )

        if not values:
            raise RuntimeError(
                "Gemini embedding không có values."
            )

        return list(values)

    def _embed_qwen(
        self,
        texts: list[str],
    ) -> list[list[float]]:
        response = (
            self.qwen_client
            .embeddings
            .create(
                model=(
                    QWEN_EMBEDDING_MODEL
                ),
                input=texts,
                dimensions=(
                    QWEN_EMBEDDING_DIMENSIONS
                ),
                encoding_format="float",
            )
        )

        if not response.data:
            raise RuntimeError(
                "Qwen embedding trả danh sách rỗng."
            )

        ordered_items = sorted(
            response.data,
            key=lambda item: item.index,
        )

        vectors = [
            list(item.embedding)
            for item in ordered_items
        ]

        if len(vectors) != len(texts):
            raise RuntimeError(
                "Số vector Qwen trả về không khớp "
                "với số text gửi đi."
            )

        return vectors