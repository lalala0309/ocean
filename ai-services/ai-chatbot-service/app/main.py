from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.intent.gemini_intent_analyzer import analyze_message
from app.rag.rag_service import RagService
from app.schemas.analyze_schema import AnalyzeRequest, AnalyzeResponse
from app.schemas.rag_schema import RagRequest, RagResponse

app = FastAPI(title="Ocean AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rag_service = RagService()


@app.get("/health")
def health():
    return {
        "status": "OK",
        "service": "ai-service",
        "stage": "3.5",
        "gemini": "enabled",
        "rag": "enabled",
        "vector_store": "faiss-local",
        "supported_documents": [".md", ".txt", ".pdf", ".docx"],
    }


@app.post("/ai/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest):
    history = [item.model_dump() for item in req.history]

    return analyze_message(
        message=req.message,
        history=history,
        current_intent=req.currentIntent,
    )


@app.post("/ai/rag/answer", response_model=RagResponse)
def rag_answer(req: RagRequest):
    return rag_service.answer(req.question)