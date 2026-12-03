from check_suppressions import find_violations


def messages(source: str) -> list[str]:
    return [message for _line, message in find_violations(source)]


def test_flags_bare_noqa():
    assert len(find_violations("x = 1  # noqa\n")) == 1


def test_flags_noqa_without_reason():
    assert len(find_violations("x = 1  # noqa: E501\n")) == 1


def test_flags_blanket_type_ignore():
    assert len(find_violations("x: int = 'a'  # type: ignore\n")) == 1


def test_flags_type_ignore_with_code_but_no_reason():
    assert len(find_violations("x: int = 'a'  # type: ignore[assignment]\n")) == 1


def test_flags_pyright_ignore_without_reason():
    assert len(find_violations("x = 1  # pyright: ignore[reportGeneralTypeIssues]\n")) == 1


def test_accepts_noqa_with_code_and_reason():
    source = "def f(x=Depends(g)):  # noqa: B008 -- FastAPI Depends idiom\n    pass\n"
    assert find_violations(source) == []


def test_accepts_type_ignore_with_code_and_reason():
    source = "x: int = 'a'  # type: ignore[assignment] -- vendor stub is wrong\n"
    assert find_violations(source) == []


def test_ignores_the_text_inside_string_literals():
    assert find_violations('MESSAGE = "do not write # noqa here"\n') == []


def test_reports_line_numbers():
    source = "a = 1\nb = 2  # noqa\n"
    assert [line for line, _ in find_violations(source)] == [2]


def test_does_not_crash_on_unparseable_source():
    assert find_violations("def broken(:\n    # noqa\n") != []
