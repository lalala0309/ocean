import os
from pathlib import Path

from dotenv import load_dotenv


load_dotenv()


BASE_DIR = Path(__file__).resolve().parent.parent

KNOWLEDGE_DIR = BASE_DIR / "knowledge"

VECTOR_STORE_DIR = BASE_DIR / "vector_store"

FAISS_INDEX_PATH = (
    VECTOR_STORE_DIR / "ocean.index"
)

CHUNKS_PATH = (
    VECTOR_STORE_DIR / "chunks.json"
)

VECTOR_METADATA_PATH = (
    VECTOR_STORE_DIR / "metadata.json"
)


# ==================================================
# GENERATIVE LLM
# ==================================================

GEMINI_API_KEY = os.getenv(
    "GEMINI_API_KEY",
    "",
).strip()

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-2.5-flash",
).strip()


QWEN_API_KEY = os.getenv(
    "QWEN_API_KEY",
    "",
).strip()

QWEN_MODEL = os.getenv(
    "QWEN_MODEL",
    "qwen-plus",
).strip()

QWEN_BASE_URL = os.getenv(
    "QWEN_BASE_URL",
    "",
).strip()


LLM_PROVIDER_ORDER = [
    item.strip().lower()
    for item in os.getenv(
        "LLM_PROVIDER_ORDER",
        "gemini,qwen",
    ).split(",")
    if item.strip()
]


# ==================================================
# EMBEDDING
# ==================================================
#
# Embedding không dùng failover tự động.
#
# Lý do:
# - vector tài liệu và vector câu hỏi phải được tạo
#   bằng cùng một embedding model;
# - Gemini và Qwen không cùng không gian vector;
# - khi đổi provider phải ingest lại toàn bộ FAISS.
#

EMBEDDING_PROVIDER = os.getenv(
    "EMBEDDING_PROVIDER",
    "qwen",
).strip().lower()


GEMINI_EMBEDDING_MODEL = os.getenv(
    "GEMINI_EMBEDDING_MODEL",
    "gemini-embedding-001",
).strip()


QWEN_EMBEDDING_MODEL = os.getenv(
    "QWEN_EMBEDDING_MODEL",
    "text-embedding-v4",
).strip()

QWEN_EMBEDDING_DIMENSIONS = int(
    os.getenv(
        "QWEN_EMBEDDING_DIMENSIONS",
        "1024",
    )
)


# ==================================================
# RAG
# ==================================================

CHUNK_SIZE = int(
    os.getenv(
        "CHUNK_SIZE",
        "900",
    )
)

CHUNK_OVERLAP = int(
    os.getenv(
        "CHUNK_OVERLAP",
        "150",
    )
)

TOP_K = int(
    os.getenv(
        "TOP_K",
        "4",
    )
)


# ==================================================
# VALIDATION
# ==================================================

SUPPORTED_LLM_PROVIDERS = {
    "gemini",
    "qwen",
}


if not LLM_PROVIDER_ORDER:
    raise RuntimeError(
        "LLM_PROVIDER_ORDER không được để trống."
    )


invalid_providers = [
    provider
    for provider in LLM_PROVIDER_ORDER
    if provider not in SUPPORTED_LLM_PROVIDERS
]

if invalid_providers:
    raise RuntimeError(
        "LLM provider không được hỗ trợ: "
        + ", ".join(invalid_providers)
    )


if (
    "gemini" in LLM_PROVIDER_ORDER
    and not GEMINI_API_KEY
):
    print(
        "CẢNH BÁO: Gemini có trong LLM_PROVIDER_ORDER "
        "nhưng chưa có GEMINI_API_KEY. "
        "Provider Gemini sẽ bị bỏ qua."
    )


if (
    "qwen" in LLM_PROVIDER_ORDER
    and not QWEN_API_KEY
):
    print(
        "CẢNH BÁO: Qwen có trong LLM_PROVIDER_ORDER "
        "nhưng chưa có QWEN_API_KEY. "
        "Provider Qwen sẽ bị bỏ qua."
    )


if not GEMINI_API_KEY and not QWEN_API_KEY:
    raise RuntimeError(
        "Phải cấu hình ít nhất một API key: "
        "GEMINI_API_KEY hoặc QWEN_API_KEY."
    )


if QWEN_API_KEY and not QWEN_BASE_URL:
    raise RuntimeError(
        "Đã cấu hình QWEN_API_KEY "
        "nhưng thiếu QWEN_BASE_URL."
    )


if EMBEDDING_PROVIDER == "gemini":
    if not GEMINI_API_KEY:
        raise RuntimeError(
            "EMBEDDING_PROVIDER=gemini "
            "nhưng thiếu GEMINI_API_KEY."
        )

elif EMBEDDING_PROVIDER == "qwen":
    if not QWEN_API_KEY:
        raise RuntimeError(
            "EMBEDDING_PROVIDER=qwen "
            "nhưng thiếu QWEN_API_KEY."
        )

    if not QWEN_BASE_URL:
        raise RuntimeError(
            "EMBEDDING_PROVIDER=qwen "
            "nhưng thiếu QWEN_BASE_URL."
        )

else:
    raise RuntimeError(
        "EMBEDDING_PROVIDER chỉ hỗ trợ "
        "'gemini' hoặc 'qwen'."
    )


if CHUNK_SIZE <= 0:
    raise RuntimeError(
        "CHUNK_SIZE phải lớn hơn 0."
    )


if CHUNK_OVERLAP < 0:
    raise RuntimeError(
        "CHUNK_OVERLAP không được âm."
    )


if CHUNK_OVERLAP >= CHUNK_SIZE:
    raise RuntimeError(
        "CHUNK_OVERLAP phải nhỏ hơn CHUNK_SIZE."
    )


if TOP_K <= 0:
    raise RuntimeError(
        "TOP_K phải lớn hơn 0."
    )