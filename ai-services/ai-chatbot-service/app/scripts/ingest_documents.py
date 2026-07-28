import json

from app.config import (
    CHUNK_OVERLAP,
    CHUNK_SIZE,
    KNOWLEDGE_DIR,
    VECTOR_METADATA_PATH,
)
from app.documents.file_document_loader import (
    FileDocumentLoader,
)
from app.rag.embedding_service import (
    EmbeddingService,
)
from app.rag.faiss_vector_store import (
    FaissVectorStore,
)
from app.rag.text_chunker import (
    TextChunker,
)


def main():
    print(
        "========================================"
    )

    print(
        "OCEAN RAG DOCUMENT INGESTION"
    )

    print(
        "========================================"
    )

    print(
        f"Thư mục tài liệu: {KNOWLEDGE_DIR}"
    )

    loader = FileDocumentLoader(
        KNOWLEDGE_DIR
    )

    print(
        "\nĐang đọc tài liệu..."
    )

    documents = loader.load_documents()

    if not documents:
        raise RuntimeError(
            "Không có tài liệu hợp lệ "
            "trong thư mục knowledge."
        )

    print(
        f"Đã đọc {len(documents)} tài liệu."
    )

    for document in documents:
        print(
            f"- {document.path}"
        )

    chunker = TextChunker(
        chunk_size=CHUNK_SIZE,
        overlap=CHUNK_OVERLAP,
    )

    print(
        "\nĐang chia tài liệu thành chunks..."
    )

    chunks = chunker.chunk_documents(
        documents
    )

    if not chunks:
        raise RuntimeError(
            "Không tạo được chunk nào "
            "từ tài liệu."
        )

    print(
        f"Đã tạo {len(chunks)} chunks."
    )

    embedding_service = (
        EmbeddingService()
    )

    print(
        "\nEmbedding provider:",
        embedding_service.provider,
    )

    print(
        "Embedding model:",
        embedding_service.model_name,
    )

    texts = [
        chunk["content"]
        for chunk in chunks
    ]

    vectors = []

    batch_size = 10

    for start in range(
        0,
        len(texts),
        batch_size,
    ):
        end = min(
            start + batch_size,
            len(texts),
        )

        print(
            f"Embedding chunk "
            f"{start + 1}-{end}/{len(texts)}"
        )

        batch_vectors = (
            embedding_service.embed_texts(
                texts[start:end]
            )
        )

        vectors.extend(
            batch_vectors
        )

    if len(vectors) != len(chunks):
        raise RuntimeError(
            "Số vector tạo được không khớp "
            "với số chunks."
        )

    if not vectors:
        raise RuntimeError(
            "Không tạo được vector nào."
        )

    vector_dimension = len(
        vectors[0]
    )

    for index, vector in enumerate(
        vectors
    ):
        if len(vector) != vector_dimension:
            raise RuntimeError(
                "Vector không đồng nhất dimension "
                f"tại vị trí {index}."
            )

    print(
        "\nĐang build FAISS..."
    )

    vector_store = (
        FaissVectorStore()
    )

    vector_store.build(
        chunks,
        vectors,
    )

    VECTOR_METADATA_PATH.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    metadata = {
        "embedding_provider":
            embedding_service.provider,

        "embedding_model":
            embedding_service.model_name,

        "embedding_dimensions":
            vector_dimension,

        "chunk_count":
            len(chunks),

        "document_count":
            len(documents),

        "chunk_size":
            CHUNK_SIZE,

        "chunk_overlap":
            CHUNK_OVERLAP,
    }

    VECTOR_METADATA_PATH.write_text(
        json.dumps(
            metadata,
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print(
        "\n========================================"
    )

    print(
        "BUILD VECTOR STORE THÀNH CÔNG"
    )

    print(
        "========================================"
    )

    print(
        json.dumps(
            metadata,
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()