# Testing

Tests call real code with a real (test) database. Fakes replace only the outside world (vendors, scanner, LLM).

## Layers to cover

- **Service tests:** call the service function with a session and a user. Fast, most of the logic.
- **API tests:** a few per endpoint through the HTTP client: success, validation failure, auth failure.
- **Access tests:** the table below. Never skip.
- **Worker tests:** drive the pipeline with fakes, including the repeat-delivery case.

## Access table (example from a real project)

```python
# (method, path template, json body). {doc} is a document id, {other} a user id.
ROUTES = [
    ("get", "/api/documents/{doc}", None),
    ("delete", "/api/documents/{doc}", None),
    ("post", "/api/documents/{doc}/share", {"email": "c@example.com", "permission": "view"}),
]

@pytest.mark.parametrize(("method", "path", "body"), ROUTES)
def test_stranger_gets_404_on_every_route(world, method, path, body): ...

@pytest.mark.parametrize(("method", "path", "body"), ROUTES)
def test_stranger_answer_is_identical_to_a_missing_document(world, method, path, body): ...
```

When an endpoint is added, add its row. Include a test that an admin does not gain access to private data unless the requirement says so.

## Rules

- Name the behaviour, not the function: `test_stranger_gets_404_on_every_route`.
- Assert on responses and stored state, not on mock call counts.
- No `time.sleep` in tests; inject the clock.
- A test that must be skipped or loosened to pass is a finding to report, not something to hide (see no-shortcuts).
- A bug fix starts with a failing test that reproduces it.
- Run the project's whole check (lint, types, tests) before calling work done.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] The service, the endpoint (success, validation failure, auth failure) and the access table are covered.
- [ ] A bug fix has a test that failed first.
- [ ] Test names say the behaviour.
- [ ] Asserts look at responses and stored state, not at mock calls.
- [ ] Only the outside world is faked.
- [ ] No `time.sleep`; the clock is injected.
- [ ] Nothing was skipped or loosened to pass.
