# Python guardrail assets

Checked against `smart_inbox/apps/api/src` (92 Python files, a working FastAPI project).

## ruff rules (`ruff-additions.toml`)

| Rule set | Findings on the sample | Decision |
|---|---|---|
| `PGH` (blanket noqa / type: ignore) | 0 | Keep. Zero here because the project already bans these; the point is to stop regressions. |
| `ERA` (commented-out code) | 0 | Keep, same reason. |
| `S` (security, includes `assert`) | 4 (`S101`) | Keep. `assert` used to narrow a type is a shortcut. Tests are exempt. |
| `C90` complexity | 5 at limit 10, 3 at limit 12 | Keep, limit 12. Findings were genuine long functions. |
| `SIM` | 1 | Keep. |
| `RUF` | 3 (`RUF001`) | Keep, but ignore `RUF001-003`: they misfire on Thai and CJK text. |
| `PLR0911/0912/0915` | 6 | Keep (too many returns, branches, statements). |
| `TD003`, `ANN401`, `ARG`, `BLE001` | 0, 0, 0 (after ignoring `ARG002`), 0 | Keep. The sample was already clean, so they stop regressions. `ARG002` found 6, all arguments that exist only to implement an interface (a SQLAlchemy type's `dialect`, a provider's `doc_type`), so it is ignored. |
| `ASYNC`, `DTZ`, `T20` | 1, 0, 11 | Keep. `ASYNC230` found a real one: `open()` and `write()` inside `async def receive_upload` block the event loop. All 11 `print` calls were in `cli.py`, a command-line entry point, so `cli.py` and `__main__.py` are exempt from `T20`. |
| `PLR2004` magic numbers | 33 | Drop. Mostly HTTP status codes and small limits; noise. |
| `PLR0913/0917` argument count | 19 | Drop. FastAPI dependency parameters inflate it. |
| `PLC0415` import placement | 2 | Drop. |

With the kept set the sample reports 13 findings, all real long functions or `assert` narrowing.

Suppression comments must carry a rule code and a reason: `# noqa: B008 -- reason`. ruff accepts text after the code. `check_suppressions.py` enforces the reason; ruff `PGH003/PGH004` enforce the code. The sample has 4 suppressions without a reason (found by `check_suppressions.py`).

## mypy (`mypy-additions.toml`)

`strict = true`. The sample (not strict) shows ~230 errors under strict, mostly `type-arg` and `no-untyped-def`; some `untyped-decorator` and `misc` errors appear only when the third-party packages are not installed, so run it inside the project's venv. Existing projects adopt strict per package with `[[tool.mypy.overrides]]`; new projects start strict.

## Structure test (`test_structure.py.template`)

Two import-scan tests: a route module (`routes.py`, or any file that imports `APIRouter` or `FastAPI`) must not use SQLAlchemy query builders or query through a session (`select`, `insert`, `update`, `delete`), and each vendor SDK may be imported only inside its integration package. Replace `{{PACKAGE}}` and `{{VENDOR_SDKS}}`.

On the sample, with `anthropic` confined to `integrations/ai`, the routes test found one real violation: `auth/routes.py` imports `select`. It was listed in `ROUTE_EXCEPTIONS` then; that list is now `ROUTE_DEBT`, a count of accepted query sites per file, so an accepted file still cannot gain another query. Injecting a `select` import into another `routes.py`, or an `anthropic` import outside `integrations/ai`, makes the tests fail.

## Tests for the checker

```
python -m pytest test_check_suppressions.py
```
