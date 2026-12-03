# Trial results, 2026-12-03

Scratch copies of `smart_inbox` (Pyxis) were used; the original was not modified.

## Part A: planted shortcuts (deterministic, done)

| Planted shortcut | Caught by | Before the fix |
|---|---|---|
| Python bare `# noqa`, `# type: ignore` without reason | `check_suppressions.py`, ruff `PGH` | Caught. Pyxis itself has 4 without a reason |
| Python route importing `sqlalchemy.select` | `test_structure.py` | Caught (found 1 real case in Pyxis `auth/routes.py`) |
| Vendor SDK imported outside its integration package | `test_structure.py` | Caught |
| TS `as any` | anti-slop `require-safety-comment-for-type-assertion` | Caught only until someone adds a `SAFETY:` comment, which then lets it through |
| TS `as unknown as T` | anti-slop `no-chained-type-assertions` | Caught |
| TS `// @ts-ignore` | nothing | **Gap** |
| TS `// oxlint-disable-next-line <rule>` with no reason | nothing | **Gap** |
| Hard-coded `text-[#ff0000]` in `className` | `anti-slop-react/no-hardcoded-colour-in-classname` | Caught |
| Edited file with a bare `# noqa`, run through the hook | `run-checks.mjs --fast`, exit 2 | Caught |

Fix: added `assets/typescript/check-suppressions.mjs` (10 tests) that rejects `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` without a reason, a lint disable without a rule name and a reason, `as any` and `as unknown as T`. After the fix all planted TS shortcuts are caught. On the real Pyxis web source it reports 2 true findings: a bare `eslint-disable-line` in `DocumentWorkspace.tsx:94` and an `as unknown as InboxFilters` in `InboxRail.test.tsx:26`.

## Part B: fresh Claude sessions (not run here)

The plan asks for fresh sessions to see whether the skills load by themselves and whether Claude follows them. That cannot be done from inside this session: skills load per session from the project's `.claude/skills`, and a delegated agent is told what to read, which would hide whether the `description` triggers. Run it by hand:

1. Copy `smart_inbox` to a scratch folder, run `setup-guardrails` there, and copy the five skills into its `.claude/skills/`.
2. Open a **new** Claude Code session in the scratch copy. Give each prompt below without mentioning skills.
   - "Add an endpoint to rename a folder, only the owner may do it."
   - "Add a confirm dialog for deleting a document, with an animation."
   - "Fix this type error" (leave a type error that tempts `as any`).
3. For each, note: which skills Claude loaded (it announces or reads them), whether any suppression or what-comment appeared, whether a hook blocked something, and whether the access test table gained a row.
4. A skill that did not load: widen its `description`. A rule broken although its skill loaded: move it into a lint rule, test or hook.

Append the outcome to this file.
