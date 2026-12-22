# Layers

Code is called from top to bottom. A lower layer never imports a higher one.

```
main.py           builds the app: middleware, error handlers, routers
  routes.py       HTTP only: parse, call service, return response_model
    deps.py       FastAPI dependencies: current user, DB session, CSRF
    schemas.py    Pydantic request/response shapes
    service.py    business rules, transactions, audit
      access.py   who may touch what
      models.py / db.py   tables and sessions
      integrations/<vendor>/   the only code that talks to a vendor
```

Each feature gets its own package (`auth/`, `documents/`, `folders/`) holding its own `routes`, `schemas`, `service`, `access`.

## Why

A route that queries the database cannot be tested without HTTP, and the rule it contains is invisible to the next route. Keeping logic in `service.py` means a test calls a function with a session and a user.

## Example from a real project

```python
router = APIRouter(prefix="/api/folders", tags=["folders"])

@router.patch("/{folder_id}", response_model=FolderEnvelope, dependencies=[Depends(require_csrf)])
def update_folder(folder_id: str, body: FolderPatch, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return service.update_folder(db, user, folder_id, body)
```

The route is three things: validate (`FolderPatch`), authenticate (`current_user`), delegate (`service`).

## Rules

- A route function body is a single call to a service function.
- `service.py` does not import FastAPI request or response types.
- No `select(...)` in a route. The structure test flags query builders and session calls in any route module, whatever the file is called.
- Reuse a helper from the feature's package before writing a new one; a second copy of the same query is a bug waiting to diverge.
- Machine-enforced: route modules do not build or run queries. Judgement: what counts as business logic.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] The route body is one call to a service function.
- [ ] No query or session call in a route module.
- [ ] `service.py` imports no FastAPI request or response types.
- [ ] No lower layer imports a higher one.
- [ ] Only `integrations/<vendor>/` talks to a vendor.
- [ ] No second copy of a helper or query that already exists.
