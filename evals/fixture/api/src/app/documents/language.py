THAI = range(0x0E00, 0x0E80)


def detect_language(title: str) -> str | None:
    if any(ord(character) in THAI for character in title):
        return "th"
    if title.isascii():
        return "en"
    return None
