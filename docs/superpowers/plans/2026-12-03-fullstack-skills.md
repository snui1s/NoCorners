# Fullstack Skills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build five Claude skills (`no-shortcuts`, `setup-guardrails`, `backend-fastapi`, `frontend-nextjs`, `ui-design`) plus an installable enforcement kit, so Claude writes maintainable Next.js + FastAPI code without per-session briefing.

**Architecture:** Skills hold judgement that a machine cannot check. Anything a machine can check (suppression comments, `Any`, layer imports, hardcoded colours) is enforced by lint, type checking, structure tests and Claude Code hooks, shipped as assets that `setup-guardrails` copies into a target project. Frontend lint builds on the vendored anti-slop plugin already in `.claude/skills/install-anti-slop`, extended by an additive plugin, never by editing upstream rules.

**Tech Stack:** Markdown skills, Node (`.mjs`) installer scripts, ruff, mypy, pytest, Oxlint (JS plugins), Claude Code hooks (`settings.json`).

**Spec:** `docs/superpowers/specs/2026-12-03-fullstack-skills-design.md`. Reference project: `C:\AITprojects\smart_inbox` (read-only; never modify it).

## Global Constraints

- Skills live in `.claude/skills/<name>/`; each has `SKILL.md` with frontmatter `name` (equal to the directory) and `description` (at most 1024 chars, states what it does and when to use it).
- `SKILL.md` stays a short router (target under 120 lines); long material goes in `references/`, copyable files in `assets/`, deterministic work in `scripts/`.
- `SKILL.md` text is English. Thai appears only in typography examples.
- Enforceable rules must have an enforcing mechanism; a rule that cannot be checked by a machine goes in a skill, and a rule that can be checked must not live only in a skill.
- Do not rewrite or edit the 19 upstream anti-slop rules; extend additively. Record any rule turned off, with the reason, in `UPSTREAM.md`.
- Installer scripts refuse to overwrite existing destinations (same behaviour as `install-anti-slop/scripts/install.mjs`).
- Do not copy Pyxis domain content (Paperless, ClamAV, Valkey) except as clearly labelled examples.
- Move `.claude/ui_typography_craft_guidelines.md` into the `ui-design` skill with all 30 rules unchanged, then delete the original.
- Each task commits separately.

## Review Focus

1. A project with no `Makefile`, no `apps/` layout, or only one of web/api: the installer must still work and say what it skipped.
2. Existing code that already contains `# noqa` / `# type: ignore` / `eslint-disable`: the suppression checker must report them with locations, not crash or silently pass.
3. `setup-guardrails` run twice on the same project: second run must refuse cleanly and change nothing.
4. A skill whose `description` is too narrow to trigger: caught by the behavioural trial in Task 8, not by the validator.
5. Hook that blocks on lint failure but lint tool is missing (fresh checkout without `.venv` / `node_modules`): hook must fail with an actionable message, not loop or hang.

---

### Task 1: Skill validator

**Files:**
- Create: `scripts/validate-skills.mjs`
- Create: `scripts/validate-skills.test.mjs`

**Interfaces:**
- Produces: CLI `node scripts/validate-skills.mjs [skillsDir]` exiting 0 when all skills are valid, 1 otherwise, printing one line per problem. Exported `validateSkill(dir: string): string[]` returning problem messages.

- [ ] **Step 1: Write failing tests** in `validate-skills.test.mjs` (`node --test`), using temp directories: `rejects_name_not_matching_directory`, `rejects_description_over_1024_chars`, `rejects_missing_frontmatter`, `rejects_skill_md_over_120_lines`, `rejects_reference_to_missing_file` (a relative markdown link in `SKILL.md` pointing to a nonexistent file), `accepts_valid_skill`. Each asserts the exact problem message substring or an empty array.
- [ ] **Step 2: Run** `node --test scripts/validate-skills.test.mjs`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `validateSkill`** and the CLI in `validate-skills.mjs`. Parse frontmatter by hand (no dependencies).
- [ ] **Step 4: Run tests.** Expected: all PASS. Also run the CLI on `.claude/skills`; `install-anti-slop` must pass (if its `SKILL.md` exceeds 120 lines, raise the validator limit for existing third-party skills via an `--max-lines` flag, do not edit that skill).
- [ ] **Step 5: Commit** `feat: add skill validator`.

### Task 2: `no-shortcuts` skill

**Files:**
- Create: `.claude/skills/no-shortcuts/SKILL.md`
- Create: `.claude/skills/no-shortcuts/references/comments.md`
- Create: `.claude/skills/no-shortcuts/references/when-lint-fails.md`

**Interfaces:**
- Produces: skill name `no-shortcuts`. Other skills link to it instead of repeating its rules.

- [ ] **Step 1: Write `SKILL.md`.** `description` must trigger on writing or editing any code and on lint/type errors. Body (short): the rules below as one-line imperatives, each linking to a reference for the reasoning.
  - Comments say why, never what. A comment explaining a hack, workaround or bug fix means fix or rename the code instead. Allowed: non-obvious business reason, external constraint (spec, ADR, vendor quirk), trade-off the next reader would undo. Required annotations (`SAFETY:` before a type assertion, the reason after a lint disable) are exempt. Delete comments that stop being true. (Source: Pyxis `AGENTS.md` "Conventions".)
  - Never silence a tool to make it pass: no `# noqa`, `# type: ignore`, `eslint-disable`, `oxlint-disable`, `@ts-ignore`, `as any`, `as unknown as T`, no widening config or severity.
  - No dead or commented-out code, no `TODO` without a task id, no catch-all `except Exception: pass`.
- [ ] **Step 2: Write `references/comments.md`:** good vs bad examples in Python and TypeScript (at least four pairs), taken as patterns from Pyxis code, not copied wholesale.
- [ ] **Step 3: Write `references/when-lint-fails.md`:** decision order when a check fails: fix the code; if the rule is truly wrong for this case, stop and ask the user before disabling; if a disable is approved, the only allowed form is rule code + reason. State what to report to the user.
- [ ] **Step 4: Verify** `node scripts/validate-skills.mjs .claude/skills` exits 0.
- [ ] **Step 5: Commit** `feat: add no-shortcuts skill`.

### Task 3: Python guardrail assets

**Files:**
- Create: `.claude/skills/setup-guardrails/assets/python/ruff-additions.toml`
- Create: `.claude/skills/setup-guardrails/assets/python/mypy-additions.toml`
- Create: `.claude/skills/setup-guardrails/assets/python/check_suppressions.py`
- Create: `.claude/skills/setup-guardrails/assets/python/test_structure.py.template`
- Create: `.claude/skills/setup-guardrails/assets/python/test_check_suppressions.py`

**Interfaces:**
- Produces: `check_suppressions.py` CLI `python check_suppressions.py <paths...>`; exit 1 and print `path:line: message` for every suppression comment (`# noqa`, `# type: ignore`, `# pyright: ignore`) that lacks both a specific code and a reason after ` -- `; exit 0 otherwise. Function `find_violations(source: str) -> list[tuple[int, str]]`.
- Produces: `test_structure.py.template`, a pytest file with placeholders `{{PACKAGE}}`, asserting by AST import scan: modules named `routes.py` never import `models`/`db` directly; nothing outside `integrations/<vendor>/` imports that vendor's SDK (vendor list is a template variable).

- [ ] **Step 1: Write failing tests** in `test_check_suppressions.py`: `flags_bare_noqa`, `flags_noqa_without_reason`, `flags_blanket_type_ignore`, `accepts_noqa_with_code_and_reason` (`# noqa: B008 -- FastAPI Depends idiom`), `ignores_the_text_inside_string_literals` (use `tokenize` so strings are not matched).
- [ ] **Step 2: Run** `python -m pytest .claude/skills/setup-guardrails/assets/python/test_check_suppressions.py`. Expected: FAIL.
- [ ] **Step 3: Implement `find_violations`** using `tokenize` over comment tokens.
- [ ] **Step 4: Write the ruff and mypy fragments.** ruff: start from Pyxis `apps/api/pyproject.toml` (`E F I UP B`) and add `PGH` (blanket ignores), `ERA` (commented-out code), `S`, `C90` (complexity), `SIM`, `RUF`; mypy: `strict = true`. Final selection is empirical: apply to a scratch copy of Pyxis `apps/api` (copy into the scratchpad directory, never the original) and keep only rules whose findings are real or fixable; drop rules that produce noise on idiomatic FastAPI (`B008` stays ignored). Record kept/dropped rules and counts in `assets/python/README.md`.
- [ ] **Step 5: Run tests.** Expected: PASS. Run ruff, mypy and the structure template against the scratch copy; the template must pass on Pyxis's real layout and fail when you inject a `from pyxis_api import models` into a `routes.py`.
- [ ] **Step 6: Commit** `feat: add python guardrail assets`.

### Task 4: Hooks and the installer

**Files:**
- Create: `.claude/skills/setup-guardrails/assets/hooks/settings.example.json`
- Create: `.claude/skills/setup-guardrails/assets/hooks/run-checks.mjs`
- Create: `.claude/skills/setup-guardrails/scripts/install.mjs`
- Create: `.claude/skills/setup-guardrails/scripts/install.test.mjs`
- Create: `.claude/skills/setup-guardrails/SKILL.md`

**Interfaces:**
- Consumes: Task 3 assets; `install-anti-slop` skill (frontend lint is delegated to it, not duplicated).
- Produces: `node install.mjs [targetDir]` copying `assets/python/*` to `<target>/tools/guardrails/python/`, `assets/hooks/*` to `<target>/.claude/hooks/`, printing a summary of what was copied and what was skipped; exit 1 without changes if any destination exists. `run-checks.mjs --fast|--full`: `--fast` lints only files changed since last commit, `--full` runs the project's full check command (read from `.claude/guardrails.json` field `fullCheck`); exits 2 with the tool output on failure (the exit code Claude Code treats as blocking), and exits 2 with an install hint if the tool is missing.

- [ ] **Step 1: Write failing tests** in `install.test.mjs` over temp directories: `copies_python_and_hook_assets`, `refuses_when_destination_exists_and_changes_nothing`, `reports_skipped_frontend_when_no_package_json`, `works_without_makefile`.
- [ ] **Step 2: Run** `node --test .claude/skills/setup-guardrails/scripts/install.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `install.mjs`** modelled on `install-anti-slop/scripts/install.mjs` (read it first and match its refuse-to-overwrite behaviour).
- [ ] **Step 4: Write `settings.example.json`:** `PostToolUse` on `Edit|Write` running `run-checks.mjs --fast`; `Stop` running `run-checks.mjs --full`. Implement `run-checks.mjs` accordingly, including the missing-tool message (Review Focus 5) and a test for it.
- [ ] **Step 5: Write `SKILL.md`** (router): fresh install versus existing project, run `install.mjs`, merge the hook example into the project's `.claude/settings.json` by hand-confirmed edit (never overwrite existing settings), then for the frontend call `install-anti-slop` and Task 5's additions. Each step ends with a "Complete when" line, like `install-anti-slop`.
- [ ] **Step 6: Run tests; run `validate-skills`.** Expected: PASS.
- [ ] **Step 7: Commit** `feat: add setup-guardrails installer and hooks`.

### Task 5: Frontend guardrail additions

**Files:**
- Create: `.claude/skills/setup-guardrails/references/frontend-base.md`
- Create: `.claude/skills/setup-guardrails/assets/oxlint-react/index.ts`
- Create: `.claude/skills/setup-guardrails/assets/oxlint-react/rules/` (one file per accepted rule)
- Create: `.claude/skills/setup-guardrails/assets/oxlint-react/UPSTREAM.md`

**Interfaces:**
- Consumes: the plugin shape in `install-anti-slop/assets/anti-slop/index.ts` (copy its structure for registering rules).
- Produces: a second Oxlint JS plugin `anti-slop-react` with the accepted rules, registered next to anti-slop.

- [ ] **Step 1: Compare bases.** Read the `cloudflare/oxlint-config` README and rule list (web). Write `references/frontend-base.md`: which anti-slop rules it covers, which it does not, and a recommendation. **Stop and show this file to the user before continuing;** the spec says to ask again if cloudflare covers the same ground.
- [ ] **Step 2: Choose rules.** Candidates: `no-fetch-in-effect` (data fetching inside `useEffect` instead of the API client layer), `no-unneeded-use-client`, `no-hardcoded-colour-in-classname` (blocks `text-[#...]`, `bg-[rgb(...)]`, hex literals in `className`; enforces `ui-design` tokens). Keep only candidates that, run against Pyxis `apps/web/src` (read-only), give true positives and few false positives; document drops.
- [ ] **Step 3: For each kept rule, write the failing rule test first** (valid and invalid code samples, following how upstream anti-slop rules are tested if tests exist; otherwise a small `oxlint` fixture run asserting diagnostics), then implement the rule.
- [ ] **Step 4: Verify** against a scratch copy of Pyxis `apps/web`: the plugin loads, each rule fires on an injected violation, and existing code produces only reviewed findings.
- [ ] **Step 5: Extend `install.mjs`** (Task 4) to copy `assets/oxlint-react/` when a `package.json` exists, with a test `copies_react_plugin_when_package_json_present`.
- [ ] **Step 6: Commit** `feat: add react guardrails on top of anti-slop`.

### Task 6: `backend-fastapi` skill

**Files:**
- Create: `.claude/skills/backend-fastapi/SKILL.md`
- Create: `.claude/skills/backend-fastapi/references/{layers,access-control,errors,jobs,migrations,testing}.md`

**Interfaces:**
- Consumes: `no-shortcuts` (link, do not repeat); Task 3 `test_structure.py.template` (referenced as the enforcement for the layer rule).

- [ ] **Step 1: Write `SKILL.md`:** `description` triggers on adding or changing endpoints, models, migrations, workers. Router to the six references, plus the five load-bearing rules in one line each: routes thin, logic in `service.py`; one module decides access and every endpoint goes through it; one error shape; slow work goes to a queue and the worker is safe to re-run; schema changes only via Alembic.
- [ ] **Step 2: Write each reference** by distilling `smart_inbox/docs/backend-overview.md`, `docs/adr/0001-engineering-conventions.md` and `apps/api/src/pyxis_api/{documents/access.py,errors.py,jobs/queue.py,worker/pipeline.py}` into generic guidance with short code excerpts labelled "example from a real project". `testing.md` includes the cross-user access test pattern. Each reference states which rule is enforced by machine (link to the Task 3 asset) and which relies on judgement.
- [ ] **Step 3: Verify** `validate-skills` passes, and a grep for `Paperless|ClamAV|Valkey` finds them only inside blocks labelled as examples.
- [ ] **Step 4: Commit** `feat: add backend-fastapi skill`.

### Task 7: `frontend-nextjs` and `ui-design` skills

**Files:**
- Create: `.claude/skills/frontend-nextjs/SKILL.md`, `.claude/skills/frontend-nextjs/references/{structure,data-and-state,testing}.md`
- Create: `.claude/skills/ui-design/SKILL.md`, `.claude/skills/ui-design/references/{tokens,responsive,accessibility,craft-guidelines}.md`
- Delete: `.claude/ui_typography_craft_guidelines.md` (after the move)

**Interfaces:**
- Consumes: `no-shortcuts`; Task 5 `no-hardcoded-colour-in-classname` (named in `ui-design` as the enforcement for token use).

- [ ] **Step 1: Move the craft guidelines** with `git mv .claude/ui_typography_craft_guidelines.md .claude/skills/ui-design/references/craft-guidelines.md`. Verify the line count is still 111 and diff shows rename only.
- [ ] **Step 2: Write `ui-design/SKILL.md`:** `description` triggers on any UI/style work. Router: motion work reads Part 1 of `craft-guidelines.md`, text work Part 2, layout Part 3, colour Part 4, states Part 5. Rules in `tokens.md`, `responsive.md`, `accessibility.md` distilled from Pyxis ADRs 0005 and 0006 and `globals.css` (tokens defined once, no hardcoded colour/radius, one button set, Tailwind utilities not CSS files, contrast 4.5:1, 40px touch targets, visible focus, reduced motion, Thai font and `lang="th"` guidance).
- [ ] **Step 3: Write `frontend-nextjs/SKILL.md`** and references from Pyxis `apps/web/src` (`app/`, `components/`, `lib/api-client`): one API client layer, server vs client components, tests by role and label, no direct third-party backend calls from the browser. Link to `ui-design` for style work.
- [ ] **Step 4: Verify** `validate-skills` passes and the guidelines file has the same 30 numbered rules (`grep -c "^[0-9]*\. \*\*"` equals 30 before and after).
- [ ] **Step 5: Commit** `feat: add frontend-nextjs and ui-design skills`.

### Task 8: Behavioural trial

**Files:**
- Create: `docs/superpowers/trials/2026-12-03-trial-results.md`

- [ ] **Step 1: Prepare** a scratch copy of Pyxis (scratchpad directory) with the new skills and guardrails installed via `setup-guardrails`.
- [ ] **Step 2: Run three fresh Claude sessions** (new session each; one prompt each, without mentioning skills): add an API endpoint with a permission check; add a UI dialog with an animation; fix a failing type error that tempts a suppression. Record for each: which skills loaded, whether any suppression or what-comment appeared, and whether hooks blocked anything.
- [ ] **Step 3: Plant violations** (`# type: ignore`, `as any`, a hardcoded `text-[#ff0000]`, a `routes.py` importing `models`) and confirm each is caught by lint, structure test or checker.
- [ ] **Step 4: Fix findings.** A skill that did not load gets its `description` widened; a rule broken despite a loaded skill moves to an enforcement mechanism. Re-run the failing trial. Write results to the results file.
- [ ] **Step 5: Commit** `docs: record skill trial results`.
