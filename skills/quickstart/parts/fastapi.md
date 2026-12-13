# Part: fastapi

A FastAPI backend managed with uv. Rules: [backend-fastapi](../../backend-fastapi/SKILL.md).

## Kind

backend

## Folder

`api/`. The Python package inside it is named after the folder (`api`), so imports read `from api.health import service`.

## Generate

1. Needs `uv` and, for the guardrails, `node`. The skill checks both before any part is generated; uv installs from https://docs.astral.sh/uv/getting-started/installation/.
2. From the project root: `uv init --package --no-workspace --vcs none api`. Check the flags with `uv init --help`. This gives `api/pyproject.toml` and `api/src/api/__init__.py`.
3. In `api/`: `uv add fastapi uvicorn`, then `uv add --dev pytest httpx2 ruff mypy`. `TestClient` needs an HTTP client: Starlette now asks for `httpx2`; if pytest warns that it wants another, install that one instead.
4. Delete the generated `main()` from `src/api/__init__.py` and the `[project.scripts]` entry that runs it: uvicorn serves the app. Replace the generated `description` placeholder in `pyproject.toml` with what the API is for, and give `api/README.md` one line saying what the folder is and how to run it.

## Shape it

Read [layers](../../backend-fastapi/references/layers.md) and [errors](../../backend-fastapi/references/errors.md) first. The health endpoint has the same shape as a real feature, so the first feature copies the right one.

- `src/api/health/`: `routes.py` (an `APIRouter`; the route body is one call to the service), `schemas.py` (a `Health` response model with `status: Literal["ok"]`) and `service.py` (returns the model). Layers rule: a route function body is a single call to a service function.
- `src/api/errors.py`: `ApiProblem(status, code)` and the handlers that turn it, `RequestValidationError`, Starlette's `HTTPException` and any unexpected exception into `{"error": {"code": ...}}`. Unexpected errors are logged with their trace and answered with code `unknown` (errors rule: never return exception text). A missing route answers `{"error": {"code": "not_found"}}`. Register each handler with `@app.exception_handler(...)` inside an `install(app)` function, so each handler keeps its own exception type: no `assert isinstance` (ruff `S101`) and no cast.
- `src/api/main.py`: `create_app()` builds the app (CORS, error handlers, routers) and `app = create_app()` at module level for uvicorn. No logic beyond wiring.
- `tests/test_health.py` (`GET /health` is 200 with `{"status": "ok"}`) and `tests/test_errors.py` (an unknown path is 404 with `{"error": {"code": "not_found"}}`; the 500 handler returns `unknown` and no exception text), through `TestClient(create_app())` ([testing](../../backend-fastapi/references/testing.md)).
- Type every function, tests included: setup-guardrails turns on mypy strict.

## Connect

- `GET /health` returns `{"status": "ok"}`, with `response_model=Health`.
- CORS: read `CORS_ORIGINS` (comma-separated) from the environment in `create_app()`; when it is unset, allow exactly the dev origins of the frontends made in this run (`http://localhost:3000` for Next.js, `http://localhost:5173` for Vite, the next port for a second frontend of the same kind), and none when the API has no frontend. Allow only `GET` and `POST` and the `Content-Type` header until a feature needs more. Never `*`.
- `api/.env.example` lists `CORS_ORIGINS` with its default.

## Run

In `api/`: `uv run uvicorn api.main:app --reload --port 8000`.

## Verify

- In `api/`: `uv run pytest -q` passes.
- With the server running: `curl -s http://localhost:8000/health` prints `{"status":"ok"}`, and `curl -s http://localhost:8000/nope` prints `{"error":{"code":"not_found"}}`.
- After setup-guardrails: `uv run ruff check .`, `uv run mypy .` and the structure test pass with an empty baseline. Do not render the route-table test yet: the skeleton has no route that takes an owned id. The report lists it for the first owned resource.
