# Corrections log

Every time a person corrects Claude (or a reviewer repeats a comment), the fix is not "remember it next time". It becomes a deterministic check or a better design. This file records which one, so the rules that still rely on memory stay visible.

Log a correction the **first** time it happens, with status `watch`. A later session cannot remember the first time; this file can. The `SessionStart` hook shows every `watch` and `open` row to each new session, and when the same correction comes back, raise **Seen** and turn it into a check. From the second time on, the `Stop` hook blocks until the row is `enforced`, or `open` with mechanism `prose` and a place in **Where**: a person decided that no machine can check it.

Order of preference, strongest first:

1. **Design it out.** Change the API or structure so the mistake cannot be written.
2. **Check it.** A lint rule, type setting, structure test or checker that fails.
3. **Say it.** Prose in a skill or `AGENTS.md`. Last resort; it stays `open`.

Status:

- `watch`: seen once, no mechanism yet.
- `open`: seen again or decided, but enforced only by prose so far.
- `enforced`: a design change or a check now makes the mistake fail.

| Date | Correction | Seen | Mechanism | Where | Status |
|---|---|---|---|---|---|
| YYYY-MM-DD | What went wrong, in one line | 1 | design / check / prose / none | file or rule name | watch / open / enforced |

## Still prose only

Rules in the log marked `watch` or `open`. Review this list now and then; each one is a candidate for a check.

-
