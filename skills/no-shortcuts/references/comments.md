# Comments: why, not what

A reader can see what the code does. A comment earns its place only by telling the reader something the code cannot.

## Bad and good pairs

### 1. Restating the code

```python
# Bad
# increment the counter
attempts += 1
```

Delete it. The code already says so.

### 2. Excusing a hack

```python
# Bad
# hack: the API sometimes returns None here, so default to empty
items = response.get("items") or []
```

```python
# Good: handle the real case in the type and the code
items = response.items  # Pydantic model: items is list[Item], default_factory=list
```

If you must handle a bad input from outside, validate it at the boundary (schema), not mid-function with an apology.

### 3. Excusing a type assertion

```ts
// Bad
// TypeScript can't tell this is a User
const user = data as User;
```

```ts
// Good: validate once at the boundary, then the type is true
const user = parseUser(data);
```

Where an assertion is truly unavoidable, the lint rule requires `SAFETY:` plus the invariant that makes it safe:

```ts
// SAFETY: the router only matches ids that were validated by parseId above.
const id = params.id as DocumentId;
```

### 4. A why that survives

```python
# Good: a vendor quirk the next reader would "fix" and break
# Paperless sets the owner to the service account on upload; the worker
# transfers it after OCR finishes, so do not set it here.
```

```python
# Good: a business reason
# Soft delete only: auditors must be able to reconstruct who owned a document.
document.deleted_at = now
```

### 5. A trade-off someone would undo

```ts
// Good
// Fixed 120ms, not spring physics: the list re-renders on every keystroke
// and a spring here made typing feel laggy.
```

## Quick test

Before writing a comment, ask: if I renamed a variable or extracted a function, would this comment be unnecessary? If yes, do that instead.

A comment that mentions "hack", "workaround", "temporary", "for now" or "should be" is a signal to fix the code, not to keep the note.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] Each comment says why, not what.
- [ ] No comment excuses a hack; the code was fixed instead.
- [ ] No comment says "workaround", "temporary" or "for now".
- [ ] Comments made untrue by this change are gone.
