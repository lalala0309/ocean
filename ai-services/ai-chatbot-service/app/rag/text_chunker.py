from app.documents.document import Document


class TextChunker:
    """
    Chia tài liệu dài thành nhiều đoạn nhỏ.

    Vì khi user hỏi, RAG chỉ cần lấy vài đoạn liên quan nhất,
    không nên đưa cả file PDF/Word dài vào Gemini.
    """

    def __init__(self, chunk_size: int = 900, overlap: int = 150):
        self.chunk_size = chunk_size
        self.overlap = overlap

    def chunk_document(self, document: Document) -> list[dict]:
        text = document.content
        chunks = []
        start = 0
        chunk_index = 0

        while start < len(text):
            end = start + self.chunk_size
            content = text[start:end].strip()

            if content:
                chunks.append({
                    "id": f"{document.id}::chunk-{chunk_index}",
                    "document_id": document.id,
                    "title": document.title,
                    "source": document.source,
                    "path": document.path,
                    "file_type": document.file_type,
                    "chunk_index": chunk_index,
                    "content": content,
                })

            chunk_index += 1
            start += self.chunk_size - self.overlap

        return chunks

    def chunk_documents(self, documents: list[Document]) -> list[dict]:
        all_chunks = []

        for document in documents:
            all_chunks.extend(self.chunk_document(document))

        return all_chunks