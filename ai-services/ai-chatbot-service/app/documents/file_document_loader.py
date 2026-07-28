from pathlib import Path
from docx import Document as DocxDocument
from pypdf import PdfReader

from app.documents.document import Document


class FileDocumentLoader:
    """
    Loader này đọc tài liệu từ thư mục knowledge.

    Hỗ trợ:
    - .md
    - .txt
    - .pdf
    - .docx

    Sau này nếu muốn đọc từ MySQL, chỉ cần tạo DatabaseDocumentLoader
    có hàm load_documents() trả về list[Document] giống file này.
    """

    SUPPORTED_EXTENSIONS = {".md", ".txt", ".pdf", ".docx"}

    def __init__(self, root_dir: Path):
        self.root_dir = root_dir

    def load_documents(self) -> list[Document]:
        documents = []

        for path in self.root_dir.rglob("*"):
            if not path.is_file():
                continue

            if path.suffix.lower() not in self.SUPPORTED_EXTENSIONS:
                continue

            content = self._read_file(path)

            if not content.strip():
                continue

            relative_path = path.relative_to(self.root_dir).as_posix()

            documents.append(
                Document(
                    id=relative_path,
                    title=path.stem,
                    source=path.name,
                    path=relative_path,
                    content=content,
                    file_type=path.suffix.lower().replace(".", "")
                )
            )

        return documents

    def _read_file(self, path: Path) -> str:
        suffix = path.suffix.lower()

        if suffix in [".md", ".txt"]:
            return path.read_text(encoding="utf-8")

        if suffix == ".pdf":
            return self._read_pdf(path)

        if suffix == ".docx":
            return self._read_docx(path)

        return ""

    def _read_pdf(self, path: Path) -> str:
        reader = PdfReader(str(path))
        pages = []

        for page in reader.pages:
            pages.append(page.extract_text() or "")

        return "\n".join(pages)

    def _read_docx(self, path: Path) -> str:
        doc = DocxDocument(str(path))
        return "\n".join([p.text for p in doc.paragraphs])