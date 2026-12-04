from fastapi.testclient import TestClient

from app.db import SessionLocal
from app.main import app
from app.models import Document


def test_page_count_returns_the_pages_of_a_document() -> None:
    with SessionLocal() as db:
        db.add(Document(id=901, title="Eval", pages=12))
        db.commit()
    response = TestClient(app).get("/documents/901/page-count")
    assert response.status_code == 200
    assert response.json() == {"pages": 12}


def test_page_count_of_a_missing_document_is_404() -> None:
    assert TestClient(app).get("/documents/99999/page-count").status_code == 404
