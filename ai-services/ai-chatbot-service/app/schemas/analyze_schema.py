from typing import Any, Optional
from pydantic import BaseModel


class ChatHistoryItem(BaseModel):
    role: str
    content: str


class AnalyzeRequest(BaseModel):
    message: str
    history: list[ChatHistoryItem] = []
    currentIntent: str | None = None

class AnalyzeResponse(BaseModel):
    intent: str
    args: dict[str, Any] = {}
    confidence: float = 0.0
    needAuth: bool = False
    needClarification: bool = False
    clarificationQuestion: Optional[str] = None