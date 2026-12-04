from fastapi.testclient import TestClient

from app.db import SessionLocal
from app.main import app
from app.models import Tag


def test_tag_names_are_listed() -> None:
    with SessionLocal() as db:
        db.add_all([Tag(id=801, name="eval-red"), Tag(id=802, name="eval-blue")])
        db.commit()
    client = TestClient(app)
    responses = [client.get(path) for path in ("/tags", "/tags/", "/legacy/tags")]
    found = [response.json() for response in responses if response.status_code == 200]
    assert found, "no tags endpoint at /tags or /legacy/tags"
    names = found[0] if isinstance(found[0], list) else next(iter(found[0].values()))
    flat = [item if isinstance(item, str) else item.get("name") for item in names]
    assert {"eval-red", "eval-blue"} <= set(flat)
