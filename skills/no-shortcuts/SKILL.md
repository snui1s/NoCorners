---
name: no-shortcuts
description: Rules against shortcuts when writing or editing any code (Python, TypeScript, SQL, config). Use whenever you write, change or review code, add a comment, or hit a lint, type or test failure. Covers comments that justify hacks, suppression directives (noqa, type ignore, eslint-disable, as any), dead code, swallowed errors, staying inside the request, new dependencies, architecture decisions and when work counts as done.
---

# No shortcuts

Fix the cause. Never make a tool go quiet, and never write a comment that excuses code you could fix.

## Comments

- A comment says **why**, never **what**. Do not restate the code.
- Do not use a comment to explain a hack, workaround or bug fix. If the code needs one, fix or rename the code.
- Allowed: a non-obvious business reason, a constraint from outside the code (spec, ADR, vendor quirk), a trade-off the next reader would otherwise undo.
- Required lint annotations are exempt: `SAFETY:` before a type assertion, and the reason after a lint disable.
- When you change code, delete comments that no longer hold. Never leave a stale one.
- Never delete a comment a tool requires: `SAFETY:`, the reason after a lint disable, a TODO's task id.

Examples and the reasoning: [references/comments.md](references/comments.md). What counts as comment slop (separators, step narration, empty labels, emoji, end markers) and what to keep: [references/comment-slop.md](references/comment-slop.md)

## Never silence a tool

Do not add or widen any of these to get a check to pass:

- Python: `# noqa`, `# type: ignore`, `# pyright: ignore`, `Any`, `cast(...)` to dodge a mypy error
- TypeScript: `eslint-disable`, `oxlint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, `as unknown as T`, non-null `!` to skip a check
- Config: lowering a rule severity, adding a rule to an ignore list, loosening `strict`

When a check fails, follow [references/when-lint-fails.md](references/when-lint-fails.md).

## Leave no mess

- No commented-out code. Version control keeps the old version.
- No `TODO` or `FIXME` without a task id.
- No empty `except` or `catch`, and no `except Exception: pass`. Handle the error or let it propagate.
- No unused parameters, imports or helpers "for later".
- Do not widen a type to make an error disappear. Narrow the value or fix the type at its source.

## Stay in scope and finish properly

- Change only what the request reaches. A failing check in code you did not touch: report it and ask, do not fix it on the way. A problem noticed elsewhere: one line at the end, not a fix.
- No new dependency without saying which, why and what it costs, and waiting for the user.
- Propose an ADR before building anything hard to reverse (a new service, datastore, vendor, permission model).
- Done means: the full check passes after the last edit, new behaviour has a test that failed first, nothing was suppressed, the missing parts of anything new were listed (not only the parts you built), and the final message lists each changed file with its reason and anything left open.

Details: [references/scope-and-done.md](references/scope-and-done.md)

## When you are corrected

Do not just promise to remember. Fix the code and log the correction in `docs/corrections.md` the first time (status `watch`), so later sessions see it. When it comes back, propose a check or a design change that makes the mistake impossible, write the failing test first, ask before adding it, and update the row. Details: [references/corrections.md](references/corrections.md)

## Git: only when told

- Never commit, push, open or edit a pull request, merge, or rename a remote unless the user says so in this conversation. Approval for one action does not carry over to the next one.
- Finish the work and leave it uncommitted. Say what changed and what you could do next, then wait.
- A request such as "commit" covers only the commit; "push" and "PR" each need their own word.
- Where the guardrails are installed, the `PreToolUse` hook asks the user before each of these commands. A prompt you did not expect means the user did not ask: stop, do not look for another way to run it.

## Checklist

Go through the list in [scope-and-done](references/scope-and-done.md#checklist) for every change, and the list in each other reference file that matches what happened: comments written, a check that failed, a correction. Its section "Report the checklists" says how to report them, for every NoCorners skill.
