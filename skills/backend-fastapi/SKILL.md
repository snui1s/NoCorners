---
name: backend-fastapi
description: Structure and conventions for FastAPI + SQLAlchemy + Alembic backends. Use when adding or changing an endpoint, a Pydantic schema, a database model, a migration, a background job or worker, an external integration, or backend tests. Covers layering (routes, service, models), a single access-control chokepoint, one error shape, queues for slow work, migrations, input and upload security, async and blocking calls, N+1 queries and pagination.
---

# Backend (FastAPI)

Write the backend so the next reader can predict where code lives. Follow [no-shortcuts](../no-shortcuts/SKILL.md) for comments and suppressions. Layering and vendor boundaries are enforced by `test_structure.py` from [setup-guardrails](../setup-guardrails/SKILL.md); the rest relies on you.

## The five rules

1. **Routes are thin.** A route parses the request, calls one service function, returns the response model. No queries, no business rules. Details: [layers](references/layers.md).
2. **One module decides access.** Every endpoint that touches an owned resource goes through it. No access means 404, not 403, so ids cannot be probed. Details: [access-control](references/access-control.md).
3. **One error shape.** Raise a single `ApiProblem(status, code)`; one handler renders it. Never leak internals in a 500. Details: [errors](references/errors.md).
4. **Slow or flaky work goes to a queue.** An HTTP request never waits on OCR, an LLM, a scan or a third-party call. Jobs are delivered at least once, so every step is safe to repeat. Details: [jobs](references/jobs.md).
5. **Schema changes only through Alembic.** Never edit tables by hand or call `create_all` outside tests. Details: [migrations](references/migrations.md).

## Adding an endpoint: checklist

1. Schema in `schemas.py` (Pydantic): reject extra fields, bound every length and size.
2. Service function in `service.py` taking `db`, the acting `user` and plain arguments. Raise `ApiProblem` for expected failures.
3. Authorization: call the access module first. Never trust an id from the client.
4. Route in `routes.py`: dependencies for the current user and DB session, `response_model` set, status code explicit. State-changing routes require the CSRF or auth dependency the project uses.
5. Tests, see [testing](references/testing.md): the happy path, validation errors, and the cross-user case (another user gets 404).
6. Add the route to the access-test table so the next endpoint cannot forget it.
7. Document the endpoint in the project's API contract and update `.env.example` for any new setting.

## Security and performance

- Bound every input, cap body size, never build SQL from strings, treat LLM and vendor output as input, never log secrets. Details: [security](references/security.md).
- No blocking calls in `async def`, a timeout on every outbound call, no N+1 queries, paginate every list with a server-side maximum. Details: [performance](references/performance.md).

## Copying existing code

Before copying a pattern from existing code, check that the file is not listed in `.claude/known-debt.md`. Files in it still break the project's own rules; copy from a file that is not, or from the project's chosen example files (the `examples` list in `.claude/guardrails.json`, when set).

## Boundaries

- Only `integrations/<vendor>/` may call that vendor's API or import its SDK. Everything else depends on a small interface (a Protocol) and receives the implementation by injection, with a fake for tests.
- Validate anything an LLM or external system returns before saving it; never persist unchecked output.
- Settings come from environment variables through one settings class with bounds on values; secrets never appear in code, logs or error bodies.
- Every request and job carries a correlation id in its logs (request id, document or job id, user id).

## Before you finish

Go through the checklist above when it applies, then the `## Checklist` at the end of each reference file that matches the change (a new endpoint: layers, access-control, errors, security, performance, testing). Fix what fails, and report it in one line as [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists) says.
