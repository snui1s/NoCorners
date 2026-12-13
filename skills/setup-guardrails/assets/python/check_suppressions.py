"""Fail when a lint or type suppression has no specific code or no reason.

Allowed form: `# noqa: B008 -- reason`, `# type: ignore[code] -- reason`.
Usage: python check_suppressions.py <file-or-dir> [...]
"""

import io
import re
import sys
import tokenize
from pathlib import Path

DIRECTIVE = re.compile(
    r"#\s*(?P<kind>noqa|type:\s*ignore|pyright:\s*ignore)(?P<rest>.*)$",
    re.IGNORECASE,
)
CODED = {
    "noqa": re.compile(r"^:\s*[A-Z]+\d+"),
    "type:ignore": re.compile(r"^\[[^\]]+\]"),
    "pyright:ignore": re.compile(r"^\[[^\]]+\]"),
}
REASON = re.compile(r"--\s*\S")


def _comments(source: str) -> list[tuple[int, str]]:
    try:
        return [
            (token.start[0], token.string)
            for token in tokenize.generate_tokens(io.StringIO(source).readline)
            if token.type == tokenize.COMMENT
        ]
    except (tokenize.TokenError, IndentationError):
        # Broken source still has to be checked; scanning lines may over-report strings.
        lines = enumerate(source.splitlines(), 1)
        return [
            (number, line[line.index("#") :]) for number, line in lines if "#" in line
        ]


SLOP = (
    (re.compile(r"#\s*[=\-*~_]{4,}"), "decorative separator comment"),
    (re.compile(r"#\s*step\s*\d+\b", re.IGNORECASE), "step-narration comment"),
    (
        re.compile(r"#\s*end\s+(of\b|if\b|for\b|while\b|def\b|class\b|try\b|with\b)"),
        "end-marker comment",
    ),
    (re.compile("[☀-➿\U0001f300-\U0001faff]"), "emoji in a comment"),
)


def find_violations(source: str) -> list[tuple[int, str]]:
    violations: list[tuple[int, str]] = []
    for line, comment in _comments(source):
        for pattern, message in SLOP:
            if pattern.search(comment):
                violations.append((line, message))
        match = DIRECTIVE.search(comment)
        if match is None:
            continue
        kind = re.sub(r"\s+", "", match.group("kind").lower())
        rest = match.group("rest").strip()
        if not CODED[kind].match(rest):
            violations.append((line, f"{kind} needs a specific rule code"))
        elif not REASON.search(rest):
            violations.append((line, f"{kind} needs a reason after ' -- '"))
    return violations


def _python_files(paths: list[str]) -> list[Path]:
    files: list[Path] = []
    for raw in paths:
        path = Path(raw)
        files.extend(sorted(path.rglob("*.py")) if path.is_dir() else [path])
    skipped = {".venv", "node_modules"}
    return [f for f in files if not skipped.intersection(f.parts) and not _own_tool(f)]


def _own_tool(path: Path) -> bool:
    """NoCorners' own checkers in tools/guardrails or tools/oxlint: tested where they come from, not the project's code."""
    parts = path.parts
    return any(parts[i] == "tools" and parts[i + 1] in {"guardrails", "oxlint"} for i in range(len(parts) - 1))


def main(argv: list[str]) -> int:
    failed = False
    for file in _python_files(argv or ["."]):
        for line, message in find_violations(file.read_text(encoding="utf-8")):
            print(f"{file}:{line}: {message}")
            failed = True
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
