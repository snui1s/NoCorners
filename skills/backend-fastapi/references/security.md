# Security

Defaults for any endpoint that takes input from outside. The access-control rules are in [access-control.md](access-control.md).

## Input

- Every request body is a Pydantic model that rejects extra fields and bounds every string, list and number.
- Cap the request body size before parsing (a middleware that answers 413), so a huge body cannot cost memory or a password hash.
- Never build SQL with string formatting. Use the ORM or bound parameters. (ruff `S608` flags string-built SQL.)
- Treat anything from an LLM, a webhook or a vendor API as input: parse and validate it before saving.

## File uploads

- Stream to a temporary file while counting bytes; stop at the limit instead of reading the whole body first.
- Decide the file type from its first bytes, not from the name or the `Content-Type` header.
- Never use the client's filename as a path. Store under a server-generated id; keep a cleaned display name separately.
- Scan or validate before the file reaches any other system, and delete the temporary file on every failure path.

## Authentication and sessions

- Hash passwords with a slow algorithm (argon2id). When the account does not exist, check against a dummy hash so the response time does not reveal it.
- Store only a hash of session and reset tokens. Compare secrets with a constant-time comparison.
- With cookie sessions, require a CSRF token on every state-changing request, set `HttpOnly`, `Secure` and `SameSite`.
- Rate-limit login, registration and password reset per IP and per account, in storage shared by all workers.

## Output and operations

- CORS lists exact origins. Never `*` together with credentials.
- Never log passwords, tokens, cookies or document contents. Log ids and the correlation id instead.
- Error bodies carry a code only (see [errors.md](errors.md)); no stack traces or SQL in responses.
- Secrets come from the environment through the settings class, with `.env.example` documenting names, never values. (ruff `S105`/`S106` flag hard-coded passwords.)
- Decide on purpose whether `/docs` and `/openapi.json` are public; a private app usually turns them off in production.

Machine-enforced: ruff `S` (SQL strings, hard-coded secrets, weak hashes, `assert`). Judgement: everything else here; check it in review.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] Request bodies reject extra fields and bound every string, list and number.
- [ ] Body size is capped before parsing.
- [ ] No SQL is built from strings.
- [ ] LLM, webhook and vendor output is validated before it is saved.
- [ ] Uploads are counted while streaming, typed by their first bytes, stored under a server id and scanned.
- [ ] Passwords use argon2id; only hashes of tokens are stored; secrets compare in constant time.
- [ ] Cookie sessions need a CSRF token and set `HttpOnly`, `Secure` and `SameSite`.
- [ ] Login, registration and reset are rate-limited.
- [ ] CORS lists exact origins.
- [ ] Logs and error bodies hold no secret, token, document content or stack trace.
- [ ] New settings are in `.env.example` by name, without values.
- [ ] Whether `/docs` is public was decided on purpose.
