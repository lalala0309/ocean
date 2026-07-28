from dataclasses import dataclass


@dataclass
class Document:
    id: str
    title: str
    source: str
    path: str
    content: str
    file_type: str