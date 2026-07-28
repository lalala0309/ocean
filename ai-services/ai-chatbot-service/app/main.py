from fastapi import FastAPI
from fastapi.middleware.cors import (
    CORSMiddleware,
)

from app.config import (
    EMBEDDING_PROVIDER,
    LLM_PROVIDER_ORDER,
)
from app.intent.gemini_intent_analyzer import (
    analyze_message,
)
from app.rag.rag_service import (
    RagService,
)
from app.schemas.analyze_schema import (
    AnalyzeRequest,
    AnalyzeResponse,
)
from app.schemas.rag_schema import (
    RagRequest,
    RagResponse,
)


app = FastAPI(
    title="Ocean AI Service",
    version="4.0.0",
    description=(
        "Ocean AI Service với "
        "Gemini + Qwen failover và RAG."
    ),
)


app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "*",
    ],

    allow_credentials=True,

    allow_methods=[
        "*",
    ],

    allow_headers=[
        "*",
    ],
)


rag_service = RagService()


@app.get(
    "/health"
)
def health():
    return {
        "status": "OK",

        "service": "ai-service",

        "stage": "multi-llm",

        "llm_provider_order":
            LLM_PROVIDER_ORDER,

        "embedding_provider":
            EMBEDDING_PROVIDER,

        "rag": "enabled",

        "vector_store":
            "faiss-local",

        "supported_documents": [
            ".md",
            ".txt",
            ".pdf",
            ".docx",
        ],
    }


@app.post(
    "/ai/analyze",
    response_model=AnalyzeResponse,
)
def analyze(
    req: AnalyzeRequest,
):
    """
    Phân tích intent và nhu cầu dịch vụ.

    Catalog service/package do chatbot-service
    lấy từ các service nghiệp vụ và gửi vào.

    Frontend không được tự cung cấp catalog này.
    """

    history = [
        item.model_dump()
        for item in req.history
    ]

    available_services = [
        item.model_dump()
        for item in req.availableServices
    ]

    candidate_packages = [
        item.model_dump()
        for item in req.candidatePackages
    ]

    return analyze_message(
        message=req.message,

        history=history,

        current_intent=(
            req.currentIntent
        ),

        consulting_context=(
            req.consultingContext
        ),

        available_services=(
            available_services
        ),

        candidate_packages=(
            candidate_packages
        ),
    )


@app.post(
    "/ai/rag/answer",
    response_model=RagResponse,
)
def rag_answer(
    req: RagRequest,
):
    """
    Trả lời câu hỏi dựa trên tài liệu Ocean.
    """

    return rag_service.answer(
        req.question
    )