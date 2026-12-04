"""Tests for test_structure.py.template: render it into a scratch project and run its checks."""

import importlib.util
from pathlib import Path
from types import ModuleType

import pytest

TEMPLATE = Path(__file__).with_name("test_structure.py.template")


def _render(root: Path, routes: str) -> ModuleType:
    package = root / "src" / "pkg" / "documents"
    package.mkdir(parents=True)
    (package / "routes.py").write_text(routes, encoding="utf-8")
    tests = root / "tests"
    tests.mkdir()
    text = TEMPLATE.read_text(encoding="utf-8").replace("{{PACKAGE}}", "pkg").replace("{{VENDOR_SDKS}}", "{}")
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
            "from typing import Annotated\nfrom sqlalchemy.ext.asyncio import AsyncSession\n\n"
            "async def f(conn: Annotated[AsyncSession, 1]):\n    return await conn.execute(1)\n",
            "conn.execute",
        ),
        ("def f(db):\n    db.add(1)\n    db.commit()\n", "db.commit"),
    ],
)
def test_a_route_that_queries_the_database_fails(tmp_path: Path, routes: str, expected: str) -> None:
    module = _render(tmp_path, routes)
    with pytest.raises(AssertionError, match=expected.replace(".", r"\.")):
        module.test_routes_do_not_build_queries()
