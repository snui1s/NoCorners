from app.documents.service import total_pages
from app.models import Document


def test_total_pages_adds_up_every_document() -> None:
    documents = [Document(title="a", pages=3), Document(title="b", pages=4)]
    assert total_pages(documents) == 7
