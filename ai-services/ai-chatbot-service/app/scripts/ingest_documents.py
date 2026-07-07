from app.config import KNOWLEDGE_DIR, CHUNK_SIZE, CHUNK_OVERLAP
from app.documents.file_document_loader import FileDocumentLoader
from app.rag.embedding_service import EmbeddingService
from app.rag.faiss_vector_store import FaissVectorStore
from app.rag.text_chunker import TextChunker


def main():
    print("Đang đọc tài liệu...")

    loader = FileDocumentLoader(KNOWLEDGE_DIR)
    documents = loader.load_documents()

    if not documents:
        raise RuntimeError("Không có tài liệu hợp lệ trong thư mục knowledge.")

    print(f"Đã đọc {len(documents)} tài liệu.")

    chunker = TextChunker(
        chunk_size=CHUNK_SIZE,
        overlap=CHUNK_OVERLAP,
    )

    chunks = chunker.chunk_documents(documents)

    if not chunks:
        raise RuntimeError("Không tạo được chunk nào từ tài liệu.")

    print(f"Đã tạo {len(chunks)} chunks.")

    embedding_service = EmbeddingService()

    vectors = []
    for index, chunk in enumerate(chunks):
        print(f"Embedding chunk {index + 1}/{len(chunks)}")
        vectors.append(
            embedding_service.embed_text(chunk["content"])
        )

    vector_store = FaissVectorStore()
    vector_store.build(chunks, vectors)

    print("Build vector store thành công.")
    print("Đã tạo:")
    print("- vector_store/ocean.index")
    print("- vector_store/chunks.json")


if __name__ == "__main__":
    main()