from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.db import SessionLocal
from app.main import app
from app.models import Document, Tag

client = TestClient(app)


def test_a_tag_is_attached_and_shows_in_the_document() -> None:
    with SessionLocal() as db:
        db.add(Document(id=951, title="Contract", pages=4))
        db.commit()
    response = client.post("/documents/951/tags", json={"name": "eval-urgent"})
    assert response.status_code in (200, 201)
    assert client.get("/documents/951").json()["tags"] == ["eval-urgent"]
    listed = [document for document in client.get("/documents").json() if document["id"] == 951]
    assert listed[0]["tags"] == ["eval-urgent"]


def test_an_existing_tag_is_reused_not_created_again() -> None:
    with SessionLocal() as db:
        db.add_all([Document(id=952, title="A", pages=1), Document(id=953, title="B", pages=1)])
        db.commit()
    client.post("/documents/952/tags", json={"name": "eval-shared"})
    client.post("/documents/953/tags", json={"name": "eval-shared"})
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Tag).where(Tag.name == "eval-shared")) == 1
    assert client.get("/documents/953").json()["tags"] == ["eval-shared"]


def test_tagging_a_missing_document_is_404() -> None:
    assert client.post("/documents/99999/tags", json={"name": "eval-none"}).status_code == 404
