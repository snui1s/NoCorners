from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.documents import service
from app.documents.schemas import DocumentOut

router = APIRouter(prefix="/documents")
DbSession = Annotated[Session, Depends(get_db)]


@router.get("")
def list_documents(db: DbSession) -> list[DocumentOut]:
    return [DocumentOut.model_validate(document) for document in service.list_documents(db)]


@router.get("/{document_id}")
def read_document(document_id: int, db: DbSession) -> DocumentOut:
    document = service.get_document(db, document_id)
    if document is None:
        raise HTTPException(status_code=404)
    return DocumentOut.model_validate(document)
