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


def test_flags_decorative_separator_comments():
    assert len(find_violations("# ===== Auth =====\nx = 1\n")) == 1
    assert len(find_violations("x = 1  # ----------\n")) == 1


def test_flags_step_narration_comments():
    assert len(find_violations("# Step 1: validate input\n")) == 1
    assert len(find_violations("# step 2 - save\n")) == 1


def test_flags_end_marker_comments():
    assert len(find_violations("if x:\n    pass  # end if\n")) == 1
    assert len(find_violations("# end of function\n")) == 1


def test_flags_emoji_in_comments():
    assert len(find_violations("# \u2705 validation\n")) == 1
    assert len(find_violations("x = 1  # \U0001F680 fast path\n")) == 1


def test_allows_plain_why_comments_and_slop_words_inside_strings():
    assert find_violations("# Retry only on 5xx: the vendor returns 429 for quota, not for faults.\n") == []
    assert find_violations('TITLE = "# ===== not a comment ====="\n') == []
    assert find_violations("# endpoint is public; no auth needed\n") == []
