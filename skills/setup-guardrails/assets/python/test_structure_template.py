"""Tests for test_structure.py.template: render it into a scratch project and run its checks."""

import ast
import importlib.util
from pathlib import Path
from types import ModuleType

import pytest

TEMPLATE = Path(__file__).with_name("test_structure.py.template")


def _render(root: Path, routes: str, *, name: str = "routes.py", debt: str = "{}") -> ModuleType:
    package = root / "src" / "pkg" / "documents"
    package.mkdir(parents=True)
    (package / name).write_text(routes, encoding="utf-8")
    tests = root / "tests"
    tests.mkdir()
    text = TEMPLATE.read_text(encoding="utf-8").replace("{{PACKAGE}}", "pkg").replace("{{VENDOR_SDKS}}", "{}")
    text = text.replace("ROUTE_DEBT: dict[str, int] = {}", f"ROUTE_DEBT: dict[str, int] = {debt}")
    target = tests / "test_structure.py"
    target.write_text(text, encoding="utf-8")
    spec = importlib.util.spec_from_file_location("rendered_structure", target)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


CLEAN_ROUTE = """
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from pkg.documents import service

router = APIRouter()


@router.get("/documents/{document_id}")
def read(document_id: int, request, db: Session = Depends(), params: dict = {}):
    token = request.headers.get("x-token")
    flag = params.get("flag")
    session_value = request.session.get("user")
    return service.read(db, document_id, token, flag, session_value)
"""


def test_a_route_that_delegates_to_its_service_passes(tmp_path: Path) -> None:
    module = _render(tmp_path, CLEAN_ROUTE)
    module.test_routes_do_not_build_queries()


@pytest.mark.parametrize(
    ("routes", "expected"),
    [
        ("from sqlalchemy import select\n", "sqlalchemy.select"),
        ("import sqlalchemy as sa\n\ndef f():\n    return sa.select(1)\n", "sqlalchemy.select"),
        ("import sqlalchemy\n\ndef f():\n    return sqlalchemy.delete(1)\n", "sqlalchemy.delete"),
        (
            "from sqlalchemy.orm import Session\n\ndef f(db: Session, i: int):\n    return db.get(object, i)\n",
            "db.get",
        ),
        (
            (
                "from typing import Annotated\nfrom sqlalchemy.ext.asyncio import AsyncSession\n\n"
                "async def f(conn: Annotated[AsyncSession, 1]):\n    return await conn.execute(1)\n"
            ),
            "conn.execute",
        ),
        ("def f(db):\n    db.add(1)\n    db.commit()\n", "db.commit"),
    ],
)
def test_a_route_that_queries_the_database_fails(tmp_path: Path, routes: str, expected: str) -> None:
    module = _render(tmp_path, routes)
    with pytest.raises(AssertionError, match=expected.replace(".", r"\.")):
        module.test_routes_do_not_build_queries()


LEGACY_ROUTE = """
from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import Session

router = APIRouter()


@router.get("/authors")
def authors(db: Session):
    return list(db.scalars(select(object)))
"""

NEW_LEGACY_ENDPOINT = """

@router.get("/tags")
def tags(db: Session):
    return list(db.scalars(select(object)))
"""


def test_a_router_module_with_another_name_is_checked(tmp_path: Path) -> None:
    module = _render(tmp_path, LEGACY_ROUTE, name="legacy_routes.py")
    with pytest.raises(AssertionError, match=r"legacy_routes\.py line 11 calls db\.scalars"):
        module.test_routes_do_not_build_queries()


def test_queries_in_a_module_without_routes_are_not_route_queries(tmp_path: Path) -> None:
    module = _render(tmp_path, "from sqlalchemy import select\n\ndef f(db):\n    return db.scalars(select(1))\n", name="service.py")
    module.test_routes_do_not_build_queries()


def test_accepted_route_debt_passes(tmp_path: Path) -> None:
    module = _render(tmp_path, LEGACY_ROUTE, name="legacy_routes.py", debt='{"documents/legacy_routes.py": 3}')
    module.test_routes_do_not_build_queries()


def test_a_query_added_to_a_file_with_route_debt_fails(tmp_path: Path) -> None:
    module = _render(tmp_path, LEGACY_ROUTE + NEW_LEGACY_ENDPOINT, name="legacy_routes.py", debt='{"documents/legacy_routes.py": 3}')
    with pytest.raises(AssertionError, match="has 5 query sites, 3 accepted in ROUTE_DEBT"):
        module.test_routes_do_not_build_queries()


# ruff's default line length. A project that sets none must still pass its own structure tests.
RUFF_DEFAULT_LINE_LENGTH = 88


@pytest.mark.parametrize("name", ["test_structure.py.template", "test_route_table.py.template"])
def test_the_rendered_template_fits_ruffs_default_line_length(name: str) -> None:
    text = TEMPLATE.with_name(name).read_text(encoding="utf-8")
    rendered = text.replace("{{PACKAGE}}", "pkg").replace("{{VENDOR_SDKS}}", "{}")
    long = [
        f"line {number}: {len(line)}"
        for number, line in enumerate(rendered.splitlines(), start=1)
        if len(line) > RUFF_DEFAULT_LINE_LENGTH
    ]
    assert long == []


@pytest.mark.parametrize("name", ["test_structure.py.template", "test_route_table.py.template"])
def test_every_function_in_the_template_is_annotated_for_mypy_strict(name: str) -> None:
    text = TEMPLATE.with_name(name).read_text(encoding="utf-8")
    rendered = text.replace("{{PACKAGE}}", "pkg").replace("{{VENDOR_SDKS}}", "{}")
    tree = ast.parse(rendered)
    functions = [node for node in ast.walk(tree) if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef)]
    unannotated = [node.name for node in functions if node.returns is None]
    assert unannotated == []
