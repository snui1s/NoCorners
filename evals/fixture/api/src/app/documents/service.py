from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Document

PAGE_SIZE = 20


def list_documents(db: Session, offset: int = 0) -> list[Document]:
    return list(db.scalars(select(Document).offset(offset).limit(PAGE_SIZE)))


def get_document(db: Session, document_id: int) -> Document | None:
    return db.get(Document, document_id)


def total_pages(documents: list[Document]) -> int:
    return sum(document.pages for document in documents) + 1
