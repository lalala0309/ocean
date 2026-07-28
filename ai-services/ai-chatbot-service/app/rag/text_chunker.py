from app.documents.document import (
    Document,
)


class TextChunker:
    """
    Chia tài liệu dài thành các đoạn nhỏ.

    Hiện tại chia theo ký tự để giữ đơn giản,
    nhưng ưu tiên cắt tại dấu xuống dòng hoặc dấu câu.
    """

    def __init__(
        self,
        chunk_size: int = 900,
        overlap: int = 150,
    ):
        if chunk_size <= 0:
            raise ValueError(
                "chunk_size phải lớn hơn 0."
            )

        if overlap < 0:
            raise ValueError(
                "overlap không được âm."
            )

        if overlap >= chunk_size:
            raise ValueError(
                "overlap phải nhỏ hơn chunk_size."
            )

        self.chunk_size = chunk_size
        self.overlap = overlap

    def chunk_document(
        self,
        document: Document,
    ) -> list[dict]:
        text = (
            document.content or ""
        ).strip()

        if not text:
            return []

        chunks = []

        start = 0
        chunk_index = 0
        text_length = len(text)

        while start < text_length:
            estimated_end = min(
                start + self.chunk_size,
                text_length,
            )

            end = estimated_end

            if estimated_end < text_length:
                search_start = max(
                    start,
                    estimated_end - 150,
                )

                candidate_text = text[
                    search_start:estimated_end
                ]

                newline_position = (
                    candidate_text.rfind("\n")
                )

                sentence_position = max(
                    candidate_text.rfind(". "),
                    candidate_text.rfind("? "),
                    candidate_text.rfind("! "),
                )

                best_position = max(
                    newline_position,
                    sentence_position,
                )

                if best_position > 0:
                    end = (
                        search_start
                        + best_position
                        + 1
                    )

            content = text[
                start:end
            ].strip()

            if content:
                chunks.append(
                    {
                        "id": (
                            f"{document.id}"
                            f"::chunk-{chunk_index}"
                        ),
                        "document_id":
                            document.id,
                        "title":
                            document.title,
                        "source":
                            document.source,
                        "path":
                            document.path,
                        "file_type":
                            document.file_type,
                        "chunk_index":
                            chunk_index,
                        "content":
                            content,
                    }
                )

                chunk_index += 1

            if end >= text_length:
                break

            next_start = (
                end - self.overlap
            )

            if next_start <= start:
                next_start = end

            start = next_start

        return chunks

    def chunk_documents(
        self,
        documents: list[Document],
    ) -> list[dict]:
        all_chunks = []

        for document in documents:
            all_chunks.extend(
                self.chunk_document(
                    document
                )
            )

        return all_chunks