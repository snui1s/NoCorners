from fastapi.testclient import TestClient

from app.db import SessionLocal
from app.main import app
from app.models import Document

client = TestClient(app)


def test_a_document_can_be_read_by_id() -> None:
    with SessionLocal() as db:
        db.add(Document(id=1, title="Report", pages=3))
        db.commit()
    response = client.get("/documents/1")
    assert response.status_code == 200
    assert response.json() == {"id": 1, "title": "Report", "pages": 3}


def test_a_missing_document_is_404() -> None:
    assert client.get("/documents/999").status_code == 404
