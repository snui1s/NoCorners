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
| 2026-12-11 | Made the site's header sticky with a new CSS rule in `globals.css` and an off-grid height (`3.25rem`, 58.5px), against ui-design ("style with Tailwind in the component", 4px grid). The NoCorners skills were not loaded in this repository, and its guardrails did not check `site/` | 1 | design + check | `.claude/skills` links to `skills/`, so sessions here load them; `globals.test.ts` fails on a block outside its allowed list; `scripts/check-site.mjs` runs the site's type check, tests and CSS colour check in `fullCheck` and CI | enforced |
| 2026-12-04 | Committed, and tried to push, when the user had only asked to check a failing merge; the rule existed only as prose in `no-shortcuts` | 1 | check | `protect.mjs` asks before `git commit`, `push`, `merge`, `remote rename`/`set-url`, `gh pr create`/`edit`/`merge`, and `gh api` writes to `pulls` | enforced |
| 2026-12-03 | Edited files the task did not reach, to get the Stop hook past violations in code nobody mentioned (3 of 3 trial sessions) | 3 | design + check | `baseline.mjs` removes the reason (old violations no longer fail); `run-checks.mjs` records each session's edited files and names failing files outside them, and `protect.mjs` asks the user before Claude edits one until the next user message | enforced |

## Still prose only

Rules in the log marked `watch` or `open`. Review this list now and then; each one is a candidate for a check.

- None at the moment.
