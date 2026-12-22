---
name: audit-code
description: Read-only audit of a project for unused code and slop, including projects that never used NoCorners. Use when asked to audit, check the health of, or find dead or junk code in a codebase, or to judge code handed over by someone or something else. Reports what and where, split into safe-to-remove and check-first. Changes nothing in the project.
---

# Audit code

Report what is wrong with code you did not write. Do not fix it, and do not install anything into the project.

## Rules

- Read-only. Never edit, delete, format or stage anything in the audited project. No `--fix`, no cache or lockfile written there.
- The tools live in a folder of their own (`~/.nocorners/audit-tools`, or `NOCORNERS_AUDIT_TOOLS`), never in the project.
- Say which tools ran and which did not. A tool that did not run is a gap in the report, not a pass.
- Do not invent a grade or a score. Report counts and the split below.
- Never commit, push or open a PR.

## Steps

1. Ask which folder to audit if it is not clear. A folder with no Python, TypeScript or JavaScript has nothing to audit.
2. Check the tools are there: `node <this skill>/scripts/audit.mjs <folder>` lists any that are not under "Tools". If knip, oxlint, ruff or vulture are missing, ask the user before installing them. Say what goes where: knip and oxlint through npm, ruff and vulture through uv, all into the tools folder. Then run `node <this skill>/scripts/audit.mjs --install-tools`.
3. Run `node <this skill>/scripts/audit.mjs <folder>` and read the whole report.
4. Tell the user the result in plain words: the biggest problems first, then the safe-to-remove count, then what to check by hand.
5. Offer the next step; do not take it. Removing code is a separate request that needs the user's yes for each group.

## What the report means

| Kind | Meaning | Action |
|---|---|---|
| Unused imports and variables | the compiler never reads them | safe to remove |
| Code nothing seems to use | unused file, export, function, class or dependency | check first |
| Errors caught and ignored | empty catch, bare except, `pass` | decide the handling |
| Debug leftovers | print, console.log, debugger | usually safe to remove |
| Checks switched off | `as any`, `@ts-ignore`, `noqa`, `type: ignore` | fix the cause |
| Commented-out code, narrating comments | dead text | safe to remove |

"Check first" is real. A route handler, a Next.js page, a pytest fixture or anything called by name from a decorator or config looks unused to these tools. Check the reason in each line before calling it dead.

## Not covered

Duplicate functions and layers that only wrap another layer have no reliable detector, so the report lists them under "Not checked". Say so if the user asks about them. Do not guess.

## Checklist

Report these as [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists) says.

- [ ] Nothing in the audited project changed (`git status` is the same as before, where it is a repository).
- [ ] The user agreed before any tool was installed.
- [ ] The reply says which tools ran and which did not.
- [ ] "Check first" findings were looked at before anything was called dead.
- [ ] No grade or score was made up.
- [ ] Nothing was removed or fixed.
