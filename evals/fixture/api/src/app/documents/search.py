from app.models import Document


def title_words(document: Document) -> list[str]:
    return document.title.lower().split()
