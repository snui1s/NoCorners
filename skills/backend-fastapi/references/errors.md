# Errors

Clients get one error shape: `{"error": {"code": "<machine_code>"}}`.

## Example from a real project

```python
class ApiProblem(Exception):
    def __init__(self, status: int, code: str, headers: dict[str, str] | None = None): ...

@app.exception_handler(Exception)
async def _unhandled(_: Request, exc: Exception):
    log.exception("unhandled error", exc_info=exc)
    return JSONResponse({"error": {"code": "unknown"}}, status_code=500)
```

Validation errors (`RequestValidationError`) and framework HTTP errors are mapped to the same shape in the same module.

## Rules

- Services raise `ApiProblem(status, code)` for failures the caller can act on. Codes are stable snake_case strings, listed in the API contract.
- Unexpected errors log the full trace server-side and return a generic code. Never return exception text, SQL, file paths or stack traces.
- Do not catch `Exception` to hide a failure. Catch the specific error you can handle; let the rest reach the handler.
- Login and lookup failures that could reveal whether an account exists return the same code and take similar time.
- A background job records a short machine-readable failure reason on the record, not free text from an exception.

Machine-enforced: broad `except` and silenced errors are flagged by ruff (`B`, `S`). Judgement: which failures are the caller's to fix.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] Expected failures raise `ApiProblem` with a stable snake_case code that the API contract lists.
- [ ] Every error, validation and framework errors included, has the one shape.
- [ ] An unexpected error logs its trace and returns only the generic code.
- [ ] No `except Exception` that hides a failure.
- [ ] Login and lookup failures do not reveal whether an account exists.
- [ ] A failed job stores a short machine-readable reason.
