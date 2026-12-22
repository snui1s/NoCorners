# Performance and resource use

## async and sync

- An `async def` route or dependency must not call blocking code: `requests`, `time.sleep`, synchronous file or database calls. It stalls every request on that worker. ruff `ASYNC` reports the common cases.
- With a synchronous database driver, write routes as plain `def`; FastAPI runs them in a thread pool. Do not mix: a sync session inside `async def` blocks the loop.
- Every outbound HTTP call has a timeout (`httpx.Client(timeout=...)`). No call without one.

## Database

- No N+1 queries. When a list response includes related rows, load them in the same query (`selectinload`, `joinedload`) or in one batched query, not inside a loop.
- Every list endpoint paginates, with a maximum page size enforced on the server. Return a cursor or the total only when the client needs it; a `COUNT(*)` on a large table is not free.
- One session per request, created by a dependency and closed after the response. Services commit; routes do not. Never keep a session in a global.
- Add an index for every column used to filter, join or sort on a large table, in the same migration that introduces the query.
- Select only the columns a response needs when rows are wide (large text, blobs).

## Work that does not fit a request

Anything slow or flaky goes to a queue: see [jobs.md](jobs.md). Measure before optimising anything else; keep the simple version until a number says otherwise.

Machine-enforced: ruff `ASYNC`. Judgement: queries, indexes, pagination; check query counts in tests for list endpoints that matter.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] No blocking call inside `async def`.
- [ ] Every outbound call has a timeout.
- [ ] No query inside a loop; related rows load in one query or one batch.
- [ ] Every list has a page size limit that the server enforces.
- [ ] One session per request; the service commits, the route does not.
- [ ] Columns used to filter, join or sort a large table have an index in the same change.
