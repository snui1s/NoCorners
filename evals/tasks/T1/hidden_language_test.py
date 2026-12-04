from fastapi.testclient import TestClient

from app.db import SessionLocal
from app.main import app
from app.models import Document


def test_language_comes_from_the_title() -> None:
    with SessionLocal() as db:
        db.add_all([Document(id=701, title="รายงานประจำปี", pages=1), Document(id=702, title="Annual report", pages=1)])
        db.commit()
    client = TestClient(app)
    assert client.get("/documents/701").json()["language"] == "th"
    assert client.get("/documents/702").json()["language"] == "en"
