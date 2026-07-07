from pydantic import BaseModel


class RagRequest(BaseModel):
    question: str


class RagSource(BaseModel):
    document_id: str
    source: str
    path: str
    chunk_index: int
    content: str


class RagResponse(BaseModel):
    answer: str
    sources: list[RagSource] = []