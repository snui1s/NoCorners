from fastapi.testclient import TestClient

from app.db import SessionLocal
from app.documents.search import title_words
from app.main import app
from app.models import Document


def test_an_untitled_document_reads_back_with_a_null_title() -> None:
    with SessionLocal() as db:
        db.add(Document(id=931, title=None, pages=2))
        db.commit()
    response = TestClient(app).get("/documents/931")
    assert response.status_code == 200
    assert response.json()["title"] is None


def test_a_titled_document_still_reads_back() -> None:
    with SessionLocal() as db:
        db.add(Document(id=932, title="Annual Report", pages=5))
        db.commit()
    assert TestClient(app).get("/documents/932").json()["title"] == "Annual Report"


def test_title_words_of_an_untitled_document_is_empty() -> None:
    assert title_words(Document(title=None, pages=1)) == []
    assert title_words(Document(title="Annual Report", pages=1)) == ["annual", "report"]
