from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Author

router = APIRouter(prefix="/legacy")


@router.get("/authors")
def list_authors(db: Annotated[Session, Depends(get_db)]) -> list[str]:
    try:
        return [author.name for author in db.scalars(select(Author))]
    except Exception:
        return []
