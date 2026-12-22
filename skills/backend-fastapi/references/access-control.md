# Access control

One module decides who may touch a resource. Every endpoint goes through it.

## Example from a real project

```python
def get_document(db, user, document_id, need="view"):
    """No access at all is a 404, the same as a missing document, so ids cannot be probed.
    Access that is too weak for the action is a 403."""
    doc = db.scalar(select(Document).where(Document.id == document_id, Document.deleted_at.is_(None)))
    perm = permission_of(db, user, doc) if doc else None
    if doc is None or perm is None:
        raise ApiProblem(404, "not_found")
    if LEVELS[perm] < LEVELS[need]:
        raise ApiProblem(403, "forbidden")
    return doc, perm
```

A second function builds the list query (`visible_documents`) so list endpoints cannot leak rows either.

## Rules

- Define permission levels once (`view < edit < owner`) and compare by rank, not by string checks scattered around.
- Not found and not allowed look identical to a stranger: same status, same body.
- An admin role does not bypass ownership for other people's private data unless a requirement says so; write the test that proves it.
- Never accept an owner or user id from the request body to decide access; take it from the authenticated user.
- List endpoints filter through the access module's query helper; never fetch everything and filter in Python.
- Soft-deleted rows are excluded by the same helper, in one place.

## The test that keeps it honest

Keep a table of every route and run the same three checks over it (see [testing](testing.md)). A new endpoint is added to the table in the same change.

Enforced by tests, not lint. Judgement: choosing the permission model.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] Every route that touches an owned resource goes through the access module first.
- [ ] A stranger gets the same 404, status and body, as for a missing resource.
- [ ] Permission levels are defined once and compared by rank.
- [ ] The acting user comes from the session, never from an id in the request.
- [ ] Lists are filtered by the access module's query helper, soft-deleted rows included.
- [ ] An admin gets no private data unless a requirement says so, and a test proves it.
- [ ] The route has its row in the access table.
