# NoCorners

[![test](https://github.com/snui1s/NoCorners/actions/workflows/test.yml/badge.svg)](https://github.com/snui1s/NoCorners/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**Claude Code skills and guardrails that stop Claude from cutting corners in Next.js + FastAPI projects.**

Left alone, a coding agent makes a failing check pass the fast way: it adds `# type: ignore`, casts through `as any`, writes a comment that excuses a hack, or hard-codes `bg-[#3b82f6]` instead of using the theme. NoCorners makes the right way the only way that passes:

- **Skills** tell Claude how to structure a backend, a frontend and a UI, so you do not brief it on every task.
- **Guardrails** (lint rules, type checks, structure tests, hooks) check that work mechanically, every time, and block Claude from finishing until it fixes the code.
- **A baseline** keeps old violations out of the way, so Claude fixes what it touches instead of rewriting your whole project.

```
You:     The type check fails on parse_amount. Fix it.
Claude:  (adds  # type: ignore)
Hook:    app/money.py:14: type:ignore needs a specific rule code
Claude:  (narrows the type at the boundary instead; the check passes)
```

In 72 scored runs, Claude did the task without a shortcut in 67% of runs on a bare project and in 100% with NoCorners ([Does it work?](#does-it-work)).

This document lists every rule, so anyone who installs it can see what it puts into their project. Want to add one? See [Contributing](#contributing).

## Start here

**1. Install the plugin**, in Claude Code. This adds the rules, which are advice:

```
/plugin marketplace add snui1s/NoCorners
/plugin install nocorners@nocorners
```

**2. Turn on the checks**, in your project. Without this step nothing is blocked:

```
/nocorners:setup
```

No project yet? In an empty folder, `/nocorners:new nextjs fastapi` makes one with the checks already on.

**3. Watch it block.** Save this shortcut as `try-me.ts` in your frontend:

```ts
export const total = 1 as any;
```

Then run the checks yourself, in a terminal at the root of the project:

```
node .claude/hooks/guardrails/check.mjs
```

It exits with an error, and the output includes:

```
try-me.ts:1: `as any` is not allowed; narrow or decode the value
```

Delete `try-me.ts` after. Claude gets the same message when it tries this, right after the edit, and cannot finish until it is fixed.

## Other ways to install

With another coding agent (Codex, Cursor and many others), through the [`skills`](https://github.com/vercel-labs/skills) installer (Node.js 22.20 or later):

```
npx skills add snui1s/NoCorners
```

This installs the nine skills as advice. The hooks that check after every edit are a Claude Code feature, but the checkers are plain scripts: ask your agent to use the `setup-guardrails` skill, and it puts the same checks in a git pre-commit hook and in CI ([how](#checks-without-claude-code)). They run at commit time, not after each edit. The results below were measured with Claude and its hooks. Installing for Codex was tried with skills 1.10.1: all nine skills arrive, and the guardrails installer runs from there. No agent other than Claude Code was then given a task.

Or without the plugin system: clone the repository and copy the folders in `skills/` into `.claude/skills/` of your project, or into `~/.claude/skills/` to use them in every project.

Requirements for the checks: Node.js 22 or later (the hooks and checkers are Node scripts) and, for the Python checks, the project's own Python with ruff and mypy.

`/nocorners:setup` installs the lint, type, hook and CI pieces described below. `/nocorners:new` takes any of `nextjs`, `react` and `fastapi`; see [quickstart](#7-quickstart).

## Core idea: skills advise, tools enforce

A skill is only text for Claude to read. It loads when its `description` matches the task, and in a long session Claude can forget it. So the work is split in two layers.

| Layer | Purpose | Examples |
|---|---|---|
| **Enforced by tools** | Rules a machine can check, checked every time, cannot be skipped | no `# type: ignore` without a reason, no hard-coded colours in `className` |
| **Read by Claude (skills)** | Judgement and structure a machine cannot check | how to split layers, how to design UI, when to use a queue |

A rule a machine can check should not live only in a skill.

Every skill has a checklist, and so does every reference file that holds rules. Claude goes through the lists that match the change and adds one line to its reply: how many lines passed, what it fixed and what it could not check. That is Claude checking its own work, so read the line as a report, not as proof; what the tools check is proof. `scripts/checklists.test.mjs` fails when a skill or a rule file has no list, or a numbered `ui-design` rule is on none.

## The nine skills

They live in `skills/` (a Claude Code plugin; see [Start here](#start-here)). Each has a short `SKILL.md` that routes to details in `references/`.

| Skill | Loads when |
|---|---|
| [`no-shortcuts`](#1-no-shortcuts) | Writing or editing any code, a lint, type or test failure, deciding what is in scope, adding a dependency, finishing a task |
| [`setup-guardrails`](#2-setup-guardrails) | Starting a project, or adding checks and hooks to an existing one |
| [`backend-fastapi`](#3-backend-fastapi) | Changing endpoints, models, migrations, workers, integrations, security or query performance |
| [`frontend-react`](#4-frontend-react) | Changing screens, components, API calls, state, auth, env variables or frontend tests in any React web app (Vite, React Router, Create React App, Gatsby, Next.js) |
| [`frontend-nextjs`](#5-frontend-nextjs) | Next.js only, on top of `frontend-react`: pages and layouts, server and client components, `server-only`, `proxy.ts`, caching, `next/image` and `next/font` |
| [`ui-design`](#6-ui-design) | Anything about look and feel: colour, type, motion, accessibility |
| [`quickstart`](#7-quickstart) | Starting a new project from parts: `nextjs`, `react` (Vite), `fastapi` |
| [`audit-code`](#8-audit-code) | Judging code you did not write: unused code, swallowed errors, leftovers, switched-off checks |
| [`cut-code`](#9-cut-code) | Removing the unused code an audit found, with a backup and the project's own checks as proof |

---

## 1. no-shortcuts

Rules that apply to every language: fix the cause, never silence a tool, never write a comment that excuses code.

### Comment rules

1. A comment says **why**, never **what**. Do not restate the code.
2. Do not use a comment to explain a hack, workaround or bug fix. If the code needs one, fix or rename the code instead.
3. Allowed comments: a non-obvious business reason, a constraint from outside the code (spec, ADR, vendor quirk), a trade-off the next reader would otherwise undo.
4. Annotations a tool requires are exempt: `SAFETY:` before a type assertion, and the reason after a lint disable.
5. When you change code, delete comments that no longer hold. Never leave a stale one.
6. Never delete a comment a tool requires: `SAFETY:`, the reason after a lint disable, a TODO's task id.

### Comment slop to delete ([comment-slop.md](skills/no-shortcuts/references/comment-slop.md))

| Pattern | Example |
|---|---|
| Decorative separators, ALL CAPS banners | `// ===== Auth =====` |
| Restating the next line | `// Initialize count` above `let count = 0` |
| Step narration | `// Step 1: validate` |
| Empty labels | `// Main logic`, `// Helper function` |
| Vague TODOs that name no task | `// TODO: improve this` |
| Docs that echo the signature | `@param price The price.` |
| Decorative emoji | `// ✅ Validation` |
| End markers | `} // end if` |
| One comment per line | `// Loop items`, `// Get item` |
| Stiff or loud wording | "This function is responsible for..." |

Length rule: one line; two only when the second carries a new fact; never three.

When asked only to clean up comments, change comments only and never touch the code. When writing new code, rule 2 applies: fix the code, do not write a comment.

### Never silence a tool

Do not add or widen any of these to make a check pass:

- Python: `# noqa`, `# type: ignore`, `# pyright: ignore`, `Any`, `cast(...)` to dodge mypy
- TypeScript: `eslint-disable`, `oxlint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, `as unknown as T`, non-null `!` to skip a check
- Config: lowering a rule's severity, adding a rule to an ignore list, loosening `strict`

### Leave no mess

- No commented-out code.
- No `TODO` or `FIXME` without a task id.
- No empty `except` or `catch`, and no `except Exception: pass`.
- No unused parameters, imports or helpers "for later".
- Do not widen a type to make an error disappear; narrow the value or fix the type at its source.

### Stay in scope and finish properly ([scope-and-done.md](skills/no-shortcuts/references/scope-and-done.md))

- Change only what the request reaches. A failing check in code you did not touch is reported, not fixed on the way; a problem noticed elsewhere is one line at the end.
- No new dependency without saying which, why and what it costs, and waiting for the user. No second library for something the project already does.
- Propose an ADR before building anything hard to reverse (a new service, datastore, vendor, permission model).
- Done means: the full check passes after the last edit, new behaviour has a test that failed first, nothing was suppressed, and the final message lists each changed file with its reason and anything left open.

### Git: only when told

Never commit, push, open or edit a pull request, merge, or rename a remote unless the user says so in this conversation. Approval for one action does not carry over to the next. Finish the work, leave it uncommitted, say what changed, and wait. A request to "commit" covers only the commit; "push" and "PR" each need their own word.

### When a check fails ([when-lint-fails.md](skills/no-shortcuts/references/when-lint-fails.md))

Work through this order and stop at the first step that fixes it.

1. Read the message and understand why the rule exists.
2. Fix the code: rename, extract, narrow the type, validate at the boundary, handle the error.
3. If a fix seems impossible, the design is often wrong. Fix the design.
4. If the rule is genuinely wrong for this case, **stop and ask the user**. Name the rule, file, line, why it does not apply, and what you would change. Do not disable it first and ask later.
5. Only with the user's approval, add a suppression, and only in the form with a rule code and a reason, for example `# noqa: B008 -- FastAPI Depends idiom`. A bare disable or a whole-file disable is never allowed.

Never counts as a fix: adding to an ignore list, lowering severity, loosening `strict`, casting through `any` or `unknown`, deleting or skipping a failing test, catching the exception and continuing.

---

## 2. setup-guardrails

Installs the enforcement into a project. Ask Claude to use the `setup-guardrails` skill, or run `node <skill folder>/scripts/install.mjs [project folder]` yourself (`<skill folder>` is `skills/setup-guardrails` in a clone).

The installer:

- **Never overwrites.** An existing destination is skipped and reported, so it is safe to run again (for example after adding the frontend).
- Puts hooks in their own folder, `.claude/hooks/guardrails/`, so existing project hooks do not collide.
- Installs the Python part next to the `pyproject.toml` it finds and the frontend part next to the `package.json` (up to two levels deep), so in a monorepo they land in `apps/api/tools/` and `apps/web/tools/`. With several packages and none at the root it installs at the root and asks for `--web <folder>` or `--api <folder>`.
- Always installs the hooks (`.claude/hooks/guardrails/`), the CI workflow (`.github/workflows/guardrails.yml`) and a corrections log template (`docs/corrections.md`).
- Never copies local tool caches (`.ruff_cache`, `.mypy_cache`, `__pycache__`, `node_modules`) or the checkers' own tests.
- Reports what it skipped.

### 2.1 Python (`tools/guardrails/python/`)

**ruff rules** (`ruff-additions.toml`)

| Rule set | Checks |
|---|---|
| `E F I UP B` | Baseline (errors, pyflakes, imports, pyupgrade, bugbear) |
| `PGH` | `# noqa` and `# type: ignore` without a specific code |
| `ERA` | Commented-out code |
| `S` | Security smells, including `assert` used as a type-narrowing shortcut |
| `C90` | Function complexity (limit 12) |
| `SIM`, `RUF` | Simplifiable code and ruff-specific rules |
| `PLR0911` `PLR0912` `PLR0915` | Too many returns, branches, statements |
| `TD003` | A TODO without a link to a task |
| `ANN401` | `Any` in an annotation |
| `ARG` | Unused arguments (`ARG002` is ignored: methods that implement an interface) |
| `BLE001` | A blind `except Exception` |
| `ASYNC` | Blocking calls inside `async def` |
| `DTZ` | Datetimes without a timezone |
| `T20` | Leftover `print` (allowed in `cli.py` and `__main__.py`) |

Ignored on purpose: `B008` (FastAPI puts `Depends()` in defaults), `RUF001-003` (they misfire on Thai and CJK text). In `tests/`, `S101 S105 S106` are allowed. Left out as too noisy: `PLR2004` (magic numbers), `PLR0913/0917` (argument counts, inflated by FastAPI parameters), `PLC0415`.

**mypy** (`mypy-additions.toml`): `strict = true` and `warn_unreachable = true`. New projects start strict. An existing project adopts it one package at a time with `[[tool.mypy.overrides]]`; do not lower the global setting.

**Python suppression checker** (`check_suppressions.py`): every `# noqa`, `# type: ignore` and `# pyright: ignore` must have a specific code and a reason after ` -- `, for example `# type: ignore[assignment] -- vendor stub is wrong`. It reads comments with `tokenize`, so text inside strings is not flagged. It also flags comment slop: decorative separators (`# =====`), step narration (`# Step 1`), end markers (`# end if`) and emoji in comments.

**Structure test** (`test_structure.py.template`), an import scan that checks:

- A route module (`routes.py`, or any file that imports `APIRouter` or `FastAPI`, such as `legacy_routes.py`) must not use SQLAlchemy query builders (`select`, `insert`, `update`, `delete`), however they are imported (`sa.select(...)` included), and must not query through a database session (`db.execute`, `db.get`, `db.add`, `db.commit` and so on). `request.session` and other `.get()` calls pass.
- A vendor SDK may be imported only inside its own integration package.
- `service.py` files (and anything under a `services/` folder) must not import `fastapi` or `starlette`.
- The scan must find real code, so a wrong package name fails instead of passing vacuously.
- Route modules that already query go in `ROUTE_DEBT` with the number of query sites accepted, so they stay visible in one place and cannot gain another query.

**Route table test** (`test_route_table.py.template`): every route that takes an owned id (`OWNED_PARAMS`, for example `document_id`) must have a row in the access test table, so a new endpoint cannot ship without a cross-user test. It fails when a route has no row, and when `OWNED_PARAMS` matches no route at all. Replace `APP_IMPORT`, `APP_EXPR`, `TABLE_IMPORT`, `TABLE_NAME` and `OWNED_PARAMS`.

### 2.2 Frontend

**TypeScript suppression checker** (`tools/guardrails/typescript/check-suppressions.mjs`):

- No `@ts-ignore` or `@ts-nocheck`.
- `@ts-expect-error` needs a reason after `--`.
- `eslint-disable` and `oxlint-disable` need a rule name and a reason after `--`; blanket disables are rejected.
- No `as any` or `<any>`.
- No `as unknown as T`.
- The same comment-slop patterns as the Python checker (`// =====`, `// Step 1`, `} // end if`, emoji), also inside multi-line `/* ... */` comments.

**Route files checker** (`tools/guardrails/typescript/check-route-files.mjs`): the files a Next.js app is missing, which no lint rule can see. By default `not-found`, `error`, `global-error` and an `icon` (an `icon.svg` or `icon.png` in the App Router folder, or `public/favicon.ico`); a missing one is one line against the app's `layout`, with what to add. `--require apple-icon,opengraph-image,robots,sitemap,manifest,loading` adds opt-in names for a public site and `--skip NAME` drops a default that does not apply. It finds `app` or `src/app` (a monorepo too) and ignores a folder with no App Router layout. Runs in `fullCheck`.

**CSS colour checker** (`tools/guardrails/typescript/check-css-colours.mjs`): a literal colour (`#fff`, `rgb()`, `hsl()`, `oklch()`, or a named colour such as `red` in a colour property) in a `.css` or `.scss` declaration. Colours belong in custom properties (`--bad: #b3261e`, or `@theme` in Tailwind 4), which rules read with `var(--bad)`; a `var()` with a literal fallback passes. The class-name rule cannot see stylesheets, so this covers them. Runs in `fullCheck` and the `fast` hook for `.css`.

**Public env checker** (`tools/guardrails/typescript/check-public-env.mjs`): a client-side variable whose name ends in a secret word (`SECRET`, `PASSWORD`, `TOKEN`, `PRIVATE_KEY`, `SERVICE_ROLE_KEY`, `DATABASE_URL` and similar), in a `.env*` file or in code. Client-side means a prefix the framework inlines into the browser bundle: `NEXT_PUBLIC_` (Next.js), `VITE_` (Vite and React Router, Vite's default `envPrefix`), `REACT_APP_` (Create React App), `EXPO_PUBLIC_` (Expo) and `GATSBY_` (Gatsby). A custom Vite `envPrefix` goes in `--prefix`. It judges the last word after the prefix, so `NEXT_PUBLIC_PASSWORD_MIN_LENGTH` passes. A name that is public by design goes in `--allow`. Runs in `fullCheck`.

**anti-slop** (`tools/oxlint/anti-slop/`): 18 generic rules, plus `oxc/no-accumulating-spread`, which ships with Oxlint.

| Rule | Disallows |
|---|---|
| `no-array-filter-map` | Adjacent `filter` then `map` passes; use lazy iterator helpers or one transformation |
| `no-reduce-accumulator-copy` | Copying a growing reducer accumulator (`Object.assign`, `Array.from`, `concat`/`slice`) |
| `no-chained-type-assertions` | Chained `as` assertions |
| `no-conditional-empty-object-spread` | Conditionally spreading `{}` to omit fields |
| `no-known-value-widening` | Passing a value with a known type into an explicitly broad or anonymous type that discards evidence |
| `no-module-mocking` | Vitest/Jest module mocking; replace dependencies through real interfaces (allowed in `*.test.ts(x)` files) |
| `no-object-parameters` | Object function parameters; use an owner-provided type parsed at its boundary |
| `no-reflect-apply` | `Reflect.apply` |
| `no-reflect-get` | `Reflect.get` |
| `no-runtime-typeof` | Runtime `typeof` checks; decode external values into meaningful types at the I/O boundary |
| `no-shape-in-symbol-names` | The substring "shape" in symbol names |
| `no-unknown-parameters` | Parameters typed `unknown` (except `cause` and type-predicate subjects) |
| `no-unknown-returns` | Functions returning `unknown` or `Promise<unknown>` |
| `no-unknown-type-aliases` | Type aliases that resolve to `unknown` |
| `no-unsafe-dictionary-type` | Dictionaries whose values are `unknown`, `any`, `object` or `{}` |
| `no-widen-then-assert` | Widening a known value, then asserting it back to a narrower type |
| `require-readable-spacing` | Requires readable blank lines between statement groups |
| `require-safety-comment-for-type-assertion` | Every type assertion except `as const` needs a `SAFETY:` comment |

Also enabled, from Oxlint's built-in rules: `typescript/no-non-null-assertion` (`value!`), `react/no-danger` (`dangerouslySetInnerHTML`), `jsx-a11y/alt-text` (an `img` or `next/image` with no `alt`), and `no-restricted-globals` with `no-restricted-properties` for `fetch`, `window.fetch`, `globalThis.fetch` and `self.fetch` outside the API client folder. `typescript/no-non-null-assertion` and the `fetch` rules are off in test files.

Effect rules (enabled only when the project uses `effect`, or on request): `no-manual-effect-error-tag`, `no-manual-tag-comparison`, `no-manual-tagged-construction`, `no-service-constructor-imports`, `prefer-effect-match`.

**anti-slop-react** (`tools/oxlint/anti-slop-react/`) is original work, added beside anti-slop without editing its rules.

| Rule | Level | Disallows |
|---|---|---|
| `no-hardcoded-colour-in-classname` | error | Arbitrary colours or radii in a class name (`bg-[#fff]`, `text-[rgb(...)]`, `bg-[color:#fff]`, `[background-color:#fff]`, `rounded-[4px]`); use tokens. Also a literal colour as a `style` prop value (`style={{ color: "#fff" }}`). Values that read `var(--x)`, `rounded-[50%]` and `rounded-[999px]` are allowed. Option `{ "forbidPalette": true }` also bans Tailwind palette classes such as `bg-red-500` (off by default, because some projects map tokens onto the palette) |
| `no-fetch-in-effect` | error | Calling `fetch` directly inside `useEffect` or `useLayoutEffect` |
| `no-unneeded-use-client` | warn | `"use client"` in a file with no hook, `on*` handler, browser global, `createContext` or `<lib.Component>` |

**Optional extra:** `@cloudflare/oxlint-config` (type-aware rules such as floating promises and `no-unsafe-*`) is not installed by default, because it needs a type-aware runner and the preset is still young. The comparison is in [frontend-base.md](skills/setup-guardrails/references/frontend-base.md).

Oxlint configuration: [frontend-oxlint-config.md](skills/setup-guardrails/references/frontend-oxlint-config.md). Updating anti-slop from upstream: [anti-slop-update.md](skills/setup-guardrails/references/anti-slop-update.md). The upstream source of anti-slop is unknown; see `assets/anti-slop/UPSTREAM.md`.

### 2.2a Baseline (`baseline.mjs`)

A ratchet, used by default in `guardrails.json`. `init` records the count per checker, file and rule (no line numbers, so moving code is not "new") in `.claude/guardrails-baseline.json`, writes `.claude/known-debt.md` and prints the worst files first as the cleanup list. `check` fails only when a count rises or a new file or rule appears, and lowers the record when something is fixed, so a fixed violation cannot return. Each checker keeps its own part of the baseline, named by `--tool` (the example config names every command), so `init` for one never erases another. Without `--tool` the name is taken from the command, skipping launchers such as `uv run`, `uvx`, `npx`, `npm exec` and `python -m`. `--cwd apps/web` runs a checker inside a package folder and still records paths from the repository root. Works with any checker that prints `path:line: [CODE ]message`: ruff concise, mypy, `oxlint --format unix` and both suppression checkers; and with `tsc --noEmit --pretty false`, whose `path(line,col): error TSxxxx` lines are read with the error code as the rule. The example `fullCheck` runs tsc this way. Why it is the default: with a plain `fullCheck` the `Stop` hook fails on old code the user never mentioned and Claude edits unrelated files to pass (seen in all three trial sessions). The backend and frontend skills tell Claude not to copy patterns from files listed in `known-debt.md`.

### 2.3 Claude Code hooks (`.claude/hooks/guardrails/`)

- **`PreToolUse`**: when Claude edits a guardrail file (lint, type or hook configuration, any `tsconfig*.json`, the plugins, the baseline), the ruff or mypy sections of `pyproject.toml`, runs a shell command that rewrites one, or runs `baseline.mjs init` (a new baseline accepts every current violation), Claude Code asks the user in the permission prompt. It also asks before `git commit`, `git push`, `git merge`, `git remote rename` or `set-url`, `gh pr create`, `edit`, `merge`, `ready`, `close` or `reopen`, and a `gh api` call that writes to `pulls`, so the "Git: only when told" rule does not rest on memory. The hook never denies or approves by itself. More paths go in `guardrails.json` under `protected`.
- **Staying in scope** (`run-checks.mjs` and `protect.mjs`): each session's edited files are recorded. When the `Stop` hook fails in a file the session has not edited, its message names the file and says to report it, and until the user's next message `protect.mjs` asks before Claude edits that file. Such a file is still checked, since Claude's change can break a file it never opened; the user decides whether fixing it is part of the task.
- **`PostToolUse`** (after `Edit`, `Write`, `MultiEdit`, `NotebookEdit` or `Bash`): checks the edited file with the commands set per extension in `.claude/guardrails.json`. On failure it blocks (exit 2) and returns the message to Claude to fix. After a `Bash` command it checks the files that changed since the previous run, so `sed -i` cannot bypass it. That record is kept per Claude Code session in `.claude/.guardrails-state/` and written atomically.
- **`SessionStart` and `UserPromptSubmit`** (`corrections-context.mjs`, and `run-checks.mjs --turn`, which ends the last block's hold on files outside the task): carry corrections across sessions; see [Corrections become checks](#corrections-become-checks).
- **`PostToolUse` on `Read`** (`debt-notice.mjs`): when Claude opens a file listed in the baseline, it adds one line to Claude's context with the file's count of old violations, its top three rules, and a reminder not to copy its patterns. Once per file per session. Code is what agents copy most, so the warning arrives where the copying starts.
- **`Stop`**: runs every check in `fullCheck` before Claude may stop, and blocks if any fails, with all the failures in one message. In the default `guardrails.json` every checker runs through `baseline.mjs`, so only new violations block.
- Loop guard: the stop hook blocks at most 3 times in a row per session, then reports without blocking and tells Claude to say what is left. The count starts again on a new user turn or when the check passes. (Claude Code also stops any stop hook after 8 continuations in a row.)
- Check output is cut to the first 20 lines per check (fewer when more than three fail), with a count of the rest, so a long report does not flood Claude's context.
- Block statistics: every block is appended to `.claude/.guardrails-state/stats.jsonl` (session, hook, rules). `node .claude/hooks/guardrails/stats.mjs` prints each rule's blocks, sessions and worst single session. A rule Claude hits many times in one session is looping: its message or its skill text needs work. Recording never breaks a check.
- If a tool is missing (no `.venv` or `node_modules`), it says what to install instead of hanging.
- If `guardrails.json` is missing, it says what to create. If it cannot be read, or the hook itself crashes, it blocks: Claude Code ignores a hook that ends with any code but 0 or 2, so a crash would otherwise let Claude finish unchecked. A crash blocks a stop once, then Claude reports that the work is unchecked. `protect.mjs` asks the user when it crashes. Not covered: a hook file that is missing or cannot load, and a full check longer than the time Claude Code gives a hook. CI is the check behind both.
- Commands run through the platform shell (cmd.exe on Windows), so write them to work there. Python scripts run through `python.mjs`, which uses `$PYTHON` or the first of `python3`, `python` and `py -3` that really runs, so the Windows Store alias for `python` is skipped. The example commands use bare `ruff` and `mypy`, which may resolve to a global install: use the project's own (`uv run ruff ...`, or the `.venv` paths) and confirm one command by hand.
- **CI** (`.github/workflows/guardrails.yml`): a pull request that changes guardrail files fails unless it has the `guardrails-change` label, and the workflow runs the full check. The baseline may go down without the label, because fixing debt lowers it; a higher count or a new entry needs the label. Skipping a local hook does not skip the check. `CODEOWNERS.example` is a starting point for owner review.
- The shell scan in `PreToolUse` is a heuristic: it looks for common writes (redirection, `sed -i`, `perl -pi`, `cp`, `mv`, `python -c`, `node -e` and so on) next to a protected path, and asks for every `git apply`, since a patch does not name its files. The git and pull request scan splits the command at `;`, `&&`, `|` and newlines outside quotes and reads the program at the start of each part, so `echo "git push"` passes and `cd api && git commit` and `bash -c "git push"` ask; a script that runs git itself is not seen. It can be fooled, and `ask` depends on the permission prompt; CI is the check that cannot be skipped.

### Checks without Claude Code

`check.mjs`, next to the hooks, runs the same full check from a terminal, a git hook, CI or another agent:

```
node .claude/hooks/guardrails/check.mjs                      # exit 1 when a check fails
node .claude/hooks/guardrails/check.mjs --install-git-hook   # run it before every commit
```

It follows `core.hooksPath` and leaves an existing `pre-commit` alone. `git commit --no-verify` skips the git hook, so the CI job stays the gate that cannot be skipped.

---

## 3. backend-fastapi

Five core rules:

1. **Routes are thin.** A route parses the request, calls one service function and returns the response model. No queries and no business rules in a route.
2. **One module decides access.** Every endpoint that touches an owned resource goes through it. No access is a 404, not a 403, so ids cannot be probed.
3. **One error shape.** Raise a single `ApiProblem(status, code)`; one handler renders `{"error": {"code": ...}}`. Never leak internals in a 500.
4. **Slow or flaky work goes to a queue.** A request never waits on OCR, an LLM, a scan or a third-party call. Jobs are delivered at least once, so every step must be safe to repeat.
5. **Schema changes only through Alembic.**

**Boundaries**

- Only `integrations/<vendor>/` may call that vendor's API or import its SDK. Everything else depends on a small interface (a Protocol) and receives the implementation by injection, with a fake for tests.
- Validate anything an LLM or external system returns before saving it.
- Settings come from environment variables through one settings class with bounds on values. Secrets never appear in code, logs or error bodies.
- Every request and job logs a correlation id.

**Checklist for a new endpoint:** schema (reject extra fields, bound lengths) → service function → authorization first → route (`response_model`, explicit status, CSRF/auth) → tests (success, validation error, another user gets 404) → add a row to the access test table → update the API contract and `.env.example`.

Details in `references/`: [security](skills/backend-fastapi/references/security.md), [performance](skills/backend-fastapi/references/performance.md), [layers](skills/backend-fastapi/references/layers.md), [access-control](skills/backend-fastapi/references/access-control.md), [errors](skills/backend-fastapi/references/errors.md), [jobs](skills/backend-fastapi/references/jobs.md), [migrations](skills/backend-fastapi/references/migrations.md), [testing](skills/backend-fastapi/references/testing.md).

- **Layers:** code is called top to bottom and a lower layer never imports a higher one. `service.py` does not import `fastapi` or `starlette` (the structure test enforces it).
- **Access:** define permission levels once (`view < edit < owner`) and compare by rank. An admin does not bypass ownership of private data unless a requirement says so. Never take an owner id from the request body. List endpoints filter through the access module's query helper.
- **Errors:** codes are stable snake_case strings listed in the API contract. Unexpected errors log the full trace and return a generic code. Do not catch `Exception` to hide a failure. Login failures return the same code and take similar time.
- **Jobs:** the worker is a separate process using the same code. The queue must not lose a held job if a worker dies. Retry with a delay and a fixed count, then dead-letter with a reason. Use one named state machine. Cross the queue with ids, not copies of data. Handle SIGTERM.
- **Migrations:** one migration per change, never edit an applied one, read the autogenerated output, add a nullable column then backfill then tighten, store time as UTC, no `create_all()` in production, no hand-written SQL against a live schema, do not drop a column in the same release that stops using it.
- **Security:** bound every input and cap body size, stream uploads with a size limit and sniff the type from bytes, argon2id passwords and hashed session tokens, CSRF on cookie sessions, rate limits in shared storage, exact CORS origins, never log secrets.
- **Performance:** no blocking calls in `async def` (ruff `ASYNC`), a timeout on every outbound call, no N+1 queries, every list paginated with a server-side maximum, one session per request, an index for every filter or sort column.
- **Testing:** service tests call functions directly, a few API tests per endpoint, the access table runs over every route, worker tests use fakes including the repeat-delivery case. Name tests by behaviour, no `time.sleep`, and a bug fix starts with a failing test.

---

## 4. frontend-react

For every React web app, whatever the framework. Five core rules:

1. **One API client.** All backend calls live in one module that owns the base URL, cookies, CSRF, error mapping and types. Components never call `fetch` directly.
2. **The browser talks only to your own API.** Never call a third-party or internal service from the browser.
3. **Types come from one place.** Request and response types are defined once next to the client. Decode unknown input at the boundary; do not scatter `typeof` checks or casts.
4. **Nothing secret in the bundle.** A variable with the framework's client prefix is public: `NEXT_PUBLIC_`, `VITE_`, `REACT_APP_`, `EXPO_PUBLIC_`, `GATSBY_`. `check-public-env.mjs` checks the names.
5. **Test behaviour through roles and labels.**

**Checklist for a new screen:** the screen where the framework puts routes, holding no business logic → components in `components/<feature>/`, one per file → data through the API client → a skeleton shaped like the content for loading, and `role="alert"` for errors → tokens and the shared button styles, no new CSS files → a test beside the component → run the whole project check.

**Never:** `fetch` inside `useEffect` for data; `any`, `as unknown as T`, `@ts-ignore` or a silenced rule to make types pass; state copied from props and synced by an effect (derive it instead); a secret behind a client prefix; business rules duplicated from the backend.

Details in `references/`: [components](skills/frontend-react/references/components.md), [data-and-state](skills/frontend-react/references/data-and-state.md), [security](skills/frontend-react/references/security.md), [testing](skills/frontend-react/references/testing.md).

- **Components:** `components/<feature>/`, `lib/api-client`, `lib/auth`. Props are a named type; prefer composition over many boolean props; heavy client libraries through dynamic `import()`.
- **Data and state:** failures are an `ApiError` with a stable `code`; the UI maps codes to messages and never shows raw server text. Load initial data where the framework gives a place for it (a server component, a route `loader`), otherwise through the API client from an event or a hook with clear loading, error and empty states. Keep state local, put shareable state (filters, panel) in the URL, and keep one session provider. Forms validate on the client with the same rules as the backend, but the backend decides. Disable submit while pending, show field errors with `role="alert"`, and keep the user's input.
- **Security:** no secret behind a client prefix; no `dangerouslySetInnerHTML`; check the scheme of URLs built from input; validate redirect targets; hiding UI is not access control.
- **Testing:** Vitest and Testing Library. Find elements by role and accessible name, not class or test id. Assert visible results and focus, not internal state. Fake only the network edge and never mock your own modules. Test keyboard behaviour (Escape closes, focus returns, Tab stays in a modal). Cover loading, empty, error and success.

---

## 5. frontend-nextjs

Next.js App Router only; everything in `frontend-react` still applies.

1. **Server first.** A component is a server component until it needs state, effects, event handlers or a browser API. Put `"use client"` on the smallest component that needs it, not on the page.
2. **Initial data loads in a server component.**
3. **Secrets stay on the server:** `NEXT_PUBLIC_*` is public; modules that use secrets start with `import "server-only"`.
4. **Protect pages on the server**, in a layout, a server component or `proxy.ts`.
5. **Make caching explicit.**

Details in `references/`: [structure](skills/frontend-nextjs/references/structure.md), [security](skills/frontend-nextjs/references/security.md), [app-router](skills/frontend-nextjs/references/app-router.md).

- **Structure:** `app/` (routes, route groups such as `(app)` and `(auth)`). Push the client boundary down. Pass serialisable props from server to client, and never import a server-only module into a client file.
- **App Router:** `loading.tsx`, `error.tsx` and `not-found.tsx` per route; `next/image` with sizes and `next/font`; caching made explicit, because the defaults differ between versions (15 stopped caching `fetch`; 16 adds `"use cache"` with `cacheComponents`, a required profile for `revalidateTag`, and renames `middleware.ts` to `proxy.ts`).

---

## 6. ui-design

Decide how it looks from tokens and craft rules, not per-component guesses.

**Core rules**

- Colours, radii, shadows and motion durations come from tokens. Never write a literal colour or radius in a component (`color-mix(... var(--x) ...)` is fine).
- Style with Tailwind utilities in the component. Do not add CSS files or class rules; the few global rules the craft guidelines need go once in `globals.css`, inside `@layer base`.
- Use one shared set of button styles; do not invent a new button look.
- Before styling, read the project's token file and look at two existing screens.
- Text contrast is at least 4.5:1 in light and dark. Touch targets are at least 44x44px. Every focusable element has a visible focus ring. Respect reduced motion.
- Design phone first, then widen.
- Never convey state by colour alone; add an icon or text.
- Thai text: set `lang="th"`, load Thai fonts through `next/font`, and give Thai about 1.6 line height (1.7 for a looped font); marks stack 1.4–1.8em tall depending on the font. Use a looped font for long reading and a loopless one for headings and UI, check Latin and Thai sizes match (`size-adjust`), and use `text-wrap: balance` on wrapping headings. Details: [thai-text](skills/ui-design/references/thai-text.md).

Details in `references/`: [tokens](skills/ui-design/references/tokens.md), [responsive](skills/ui-design/references/responsive.md), [accessibility](skills/ui-design/references/accessibility.md).

- **Tokens:** defined in one place and exposed to Tailwind. Every colour has a light and a dark value. Neutral greys carry a slight tint (no pure `#808080`), and text and the page background are not pure `#000` or `#FFF`. Status colours pass contrast and come with an icon or text. Spacing follows a 4px grid. Easing and durations are tokens too, including the values the craft guidelines give (a hairline border is `--border-subtle`, not a typed `rgba(...)`); a nested container's radius is the inner token plus the padding. Need a new colour? Add the token first; do not tint a component locally. Buttons come from one module (regular 44px tall; small and icon buttons may look smaller but keep a 44x44px hit area).
- **Responsive:** name the screen variants once (phone, tablet, wide) plus `touch:` for coarse pointers. Inputs are at least 16px on touch screens so iOS does not zoom. No fixed widths that overflow 360px. Large headings and gaps start at phone size and grow with `clamp()` or screen variants. Tables become cards or scroll inside their own box. Reserve space to avoid layout shift. Dialogs fit the viewport.
- **Accessibility:** use the right element first and add `role` or `aria-*` only when needed. Every image has an `alt` that says what it tells the reader (`alt=""` if decorative), and heading levels do not skip. Icon-only buttons have an `aria-label`, and toggles use `aria-pressed`. Use native `<dialog>` with `showModal()`. Errors use `role="alert"` and passive status uses `role="status"`. Turn off animation under `prefers-reduced-motion`.

**Checklists:** `SKILL.md` has a core list for every UI change, and each file in `references/` ends with its own, so every one of the 96 rules is on a list.

### The 30 craft rules ([craft-guidelines.md](skills/ui-design/references/craft-guidelines.md))

Read only the part that matches the work.

| Work | Section |
|---|---|
| Animation, transitions, gestures, press feedback | Part 1: UI Motion & Interaction (rules 1-10) |
| Fonts, line height, wrapping, numbers in text | Part 2: Typography & Text Layout (rules 11-20) |
| Radii, borders, alignment, spacing | Part 3: Spatial & Geometry (rules 21-23) |
| Colour, shadows, dark mode | Part 4: Color & Elevation (rules 24-26) |
| Hit areas, loading, skeletons, layout shift | Part 5: States, Resilience & Polish (rules 27-30) |

The 30 rules: 1 Entrances · 2 Buttons (Tactile Feedback) · 3 Wrong Passwords / Error States · 4 Steppers & Wizards · 5 Accordions · 6 GPU-Accelerated Movement · 7 Theme Switches · 8 Tooltips · 9 Flicks & Drags (Physics) · 10 Carousels & Overscroll · 11 Comfortable Line Heights · 12 Box Padding Balance · 13 Element Alignment · 14 Text Alignment Defaults · 15 Optimal Line Length (Measure) · 16 Font Weight Contrast · 17 Vertical Text Spacing · 18 Proximity & Grouping · 19 Button & Input Proportions · 20 Marketing & Landing Page Scale · 21 Concentric Border Radius · 22 Hairline Translucent Borders · 23 Optical Alignment · 24 Tinted Neutrals · 25 Layered Shadows · 26 Dark Mode Elevation & Desaturation · 27 Tabular Numbers · 28 Generous Hit Areas · 29 Optimistic UI & Content-Matched Skeletons · 30 Zero Layout Shift (CLS Prevention)

### The 19 UX principles ([ux-principles.md](skills/ui-design/references/ux-principles.md))

| Work | Section |
|---|---|
| Buttons on a screen, type scale, where the eye goes | Part 6: Hierarchy & Focal Point (rules 31-34) |
| Menus, long forms, settings, defaults | Part 7: Cognitive Load & Decisions (rules 35-38) |
| Button placement, destructive actions, response time, conventions | Part 8: Ergonomics & Interaction (rules 39-41) |
| Accent and status colours, surfaces, elevation | Part 9: Colour Architecture & Surfaces (rules 42-44) |
| Empty, loading, edge and error states, validation, undo | Part 10: States & Error Prevention (rules 45-47) |
| Button labels, headings, error text | Part 11: Microcopy & Scannability (rules 48-49) |

The 19 rules: 31 One Primary Action per View · 32 The Squint Test · 33 Type Scale & Weights · 34 Leading the Eye · 35 Hick's Law · 36 Chunking · 37 Progressive Disclosure · 38 Smart Defaults · 39 Fitts's Law · 40 Doherty Threshold (400ms) · 41 Jakob's Law · 42 60-30-10 · 43 Semantic Colour Isolation · 44 Elevation by Surface, Not Heavy Shadow · 45 Design All Five States · 46 Prevent Errors Before Reporting Them · 47 Undo Over Confirm · 48 Action-Oriented Labels · 49 Front-Load Text

Rule 44 narrows rule 25: layered shadows stay faint, in light mode only, on floating layers (dropdowns, dialogs, toasts).

### The 13 visual identity rules ([visual-identity.md](skills/ui-design/references/visual-identity.md))

For new products, new screens and landing pages. In an existing project the project's own look wins; Claude does not restyle it to apply these. Start with rule 60: pick one direction (product, editorial, utilitarian or warm/tactile) and say it in a line.

| Work | Section |
|---|---|
| Fonts, colour ends, gradients, display type, spacing rhythm, decoration | Part 12: Identity (rules 50-55) |
| Hero, bento grid, section breaks, closing section | Part 13: Landing Pages & Marketing (rules 56-59, guidelines; the product direction) |
| Choosing a direction, a signature detail, real copy and data | Part 14: Direction & Honesty (rules 60-62; 60 and 61 are guidelines) |

The 13 rules: 50 Type Pairing · 51 Tinted Ends · 52 No Decorative Gradients or Glow · 53 Display Type Setting (Latin only) · 54 Rhythm By Role · 55 No Filler Decoration · 56 Asymmetric Hero · 57 Purposeful Bento Grid · 58 Section Transitions · 59 Closing Section · 60 Aesthetic Direction · 61 Signature Moment · 62 Honest Copy & Data

Rule 53 sets display headings tighter than rule 11 on purpose, for Latin text only; rule 51 allows a white card on a tinted page. The same idea adds marketing headline copy to rule 48 and an easing token to the token rules.

### The 26 motion rules ([motion.md](skills/ui-design/references/motion.md))

Rules 63-96 continue rules 1-10 (single interactions) with reduced motion, performance, timing, state changes, the judgement of whether to animate at all, and hover and focus. Rules 63-76 follow [iart-ai/web-animation-skills](https://github.com/iart-ai/web-animation-skills) and rules 77-84 follow [emilkowalski/skills](https://github.com/emilkowalski/skills) (Copyright (c) 2026 Emil Kowalski); both are MIT-licensed and the text here is rephrased.

| Work | Section |
|---|---|
| What to remove, soften or keep when the user reduces motion | Part 15: Reduced Motion (rules 63-67; 67 is a guideline) |
| Shadows, layout changes, script reads and writes, `will-change`, checking the frame | Part 16: Performance (rules 68-72; 72 is a guideline) |
| Duration bands, enter slower than exit, `@starting-style`, one continuous state change | Part 17: Timing & State (rules 73-76) |
| Whether to animate at all, interruptible UI, popover origin, stagger and exits, cheap frames | Part 18: Motion Judgement (rules 77-84) |
| What a link or button does on hover and keyboard focus | Part 20: Hover & Focus (rules 93-96; 94 is a guideline) |

The 26 rules: 63 Tiered Reduced Motion · 64 Neutralising Safety Net · 65 Opt In For Elaborate Motion · 66 JS-Driven Motion · 67 Pause For Long Motion · 68 Shadows By Opacity · 69 Layout Change By Transform · 70 Reads Before Writes · 71 Measured `will-change` · 72 Check The Frame · 73 Duration Bands · 74 Enter Slower Than Exit · 75 CSS Enter And Exit · 76 One Continuous State Change · 77 Frequency Gate · 78 Purpose Test · 79 Name The Properties · 80 Transitions For Interruptible UI · 81 Origin-Aware Popovers · 82 One Entrance Per Container · 83 Exits Together, Short, Matching · 84 Cheap Frames · 93 Every Pressable Answers Hover · 94 Hover Never Carries Information Alone · 95 Hover And Focus Match · 96 Content On Hover Or Focus.

Rule 63 replaces the single "turn all motion off" rule: removing every transition makes elements teleport and drops focus rings and loading indicators. Rule 74 forbids `ease-in` for UI (it starts slowly while the user is watching) and keeps exits shorter than entrances.

### The 8 mobile web rules ([mobile.md](skills/ui-design/references/mobile.md))

For screens used on a phone. Written from the mobile-native skill in [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT), rephrased.

| Work | Section |
|---|---|
| Hover, viewport height, input zoom, tap feedback, safe areas, scrolling, selection, theme colour | Part 19: Mobile Web (rules 85-92; 92 is a guideline) |

The 8 rules: 85 Hover Only Where Hover Exists · 86 Viewport Units · 87 Inputs Never Zoom The Page · 88 Instant Tap Feedback · 89 Safe Areas · 90 Scroll Ownership · 91 Selection On Controls Only · 92 Theme Colour And Real Hardware.

---

## 7. quickstart

`/nocorners:new <parts>` starts a new project in an empty folder from parts: `nextjs` (Next.js App Router), `react` (React with Vite) and `fastapi` (FastAPI with uv), alone or together. Each part has one recipe in `skills/quickstart/parts/`. The recipe runs the stack's official generator at its latest version, so nothing in the plugin pins a framework version. It then shapes the result by pointing at the other skills instead of restating them.

What you get is a bare skeleton:
- the folder layout the skills describe;
- a `/health` endpoint with one error shape and CORS limited to the frontends' origins;
- a frontend whose single API client shows the health result, with loading and error states;
- the Next.js route files and icon;
- neutral design tokens;
- tests for each part.

Then `setup-guardrails` installs the checks. Before Claude reports, it verifies:
- the full check passes with an empty baseline;
- the builds and tests pass;
- the page shows the API's state, with the servers running.

There is no database, auth, deployment or sample feature, and Claude does not commit. The report lists what a finished app still needs, including choosing the product's visual direction.

To add a stack, write one recipe with the same sections (Kind, Folder, Generate, Shape it, Connect, Run, Verify); NoCorners must have a skill and guardrails for it first. `scripts/quickstart.test.mjs` keeps the recipes, the skill's parts table and the command in step.

---

## 8. audit-code

`/nocorners:audit [folder]` reads a project, including one that never used NoCorners, and reports what is wasted or sloppy in it. It changes nothing in that project and installs nothing there.

It runs ruff and vulture for Python, and oxlint and knip for TypeScript and JavaScript, plus the suppression checkers this plugin already has. The report counts findings by kind and splits them:
- safe to remove: unused imports and variables, debug leftovers, commented-out code;
- check first: unused files, exports, functions and dependencies, because a framework may call them by name (a FastAPI route handler looks unused to vulture, and the report says so);
- decide: errors that are caught and ignored, and checks switched off.

The tools live in `~/.nocorners/audit-tools` (or `NOCORNERS_AUDIT_TOOLS`), installed once with `node skills/audit-code/scripts/audit.mjs --install-tools`; Claude asks before it does that. A tool that is missing is listed as "NOT run", never as a pass. There is no grade or score. Duplicate functions and layers that only wrap another layer are not detected yet, and the report says so.

Tried on one real project (`cafe_finder`, 4,245 files outside `node_modules`, `.git` and `.next`): the file list and sizes were the same before and after. It found no unused code that was really unused: 11 of its 12 "check first" lines were framework-registered functions and methods, and the twelfth was a dev dependency (`oxlint`) that npm scripts run.

---

## 9. cut-code

`/nocorners:cut [folder]` removes the unused code that a tool can remove by itself. With no options it only shows the plan. It changes a project only when told to apply a group, and then:

1. it runs the project's own checks (you give the command, for example typecheck and tests) and stops if they already fail;
2. it copies every file the project owns to `~/.nocorners/cut-backups/<time>` (git is not needed, so a project that is not committed is covered);
3. it runs the tool's own safe fix: ruff for unused Python imports, knip for unused exports, unused files and unused dependencies;
4. it runs the checks again, and if they fail it puts every file back.

It does not cut unused functions or classes (vulture cannot remove them, and most of what it flags is registered by a framework), unused variables (ruff's fix is unsafe) or debug leftovers. Removing a dependency edits `package.json` only; you update the lockfile. `--restore <backup folder>` undoes an applied cut later.

Tried on scratch projects only, with and without git: one cut that passed removed an import, an `export`, an orphan file and a dependency; one whose check failed afterwards restored every file. It was not run on a real project.

---

## Rules not enforced by tools

These live only in the skills. A machine cannot check them yet, so they rely on review.

- How to split layers, and what counts as business logic.
- The design of the permission model.
- Whether slow work should go to a queue.
- Staying inside the request, new dependencies, and when an ADR is needed.
- N+1 queries, pagination limits and missing indexes.
- Route protection and caching choices in Next.js.
- UI judgement, for a reviewer (person or LLM) with the screen in front of them: the squint test and hierarchy (rules 32, 33), leading the eye with F and Z patterns (34), 60-30-10 (42), optical alignment (23), one primary action (31), action labels and front-loaded text (48, 49), the visual identity rules (50-62: whether a screen looks like the template average is a judgement, though the fonts and the gradients could become lint rules), and `tabular-nums` on numbers that change (27, which a script cannot tell apart from static numbers). Touch target size is checked by the Playwright test in [frontend-react testing](skills/frontend-react/references/testing.md), not by lint, because buttons get their size in too many ways for a class-name check.
- Known limits of rules that do exist: the structure test treats a receiver as a database session only when it is annotated with a `Session` type or named `db`, `db_session` or `session`, so a session under another name, or one reached through an attribute (`self.db.get`), passes; `check-public-env.mjs` judges a name by its last word, so a secret named like a setting (`NEXT_PUBLIC_STRIPE_KEY`) passes; the colour rule does not see class strings or colours kept in constants, nor a colour inside a longer `style` value such as `border: "1px solid #ccc"` (only a value that is itself a colour), and palette classes only with `forbidPalette`; the fetch rules see `fetch`, `window.fetch`, `globalThis.fetch` and `self.fetch`, not a copy kept in a variable; `no-unneeded-use-client` is a heuristic; the colour rule lets radii of three or more digits through (for example `rounded-[100px]`), as a pill idiom; the TypeScript suppression checker reads lines with a simple scanner, so a regex literal containing `//` or a quote can hide a later `as any` or comment on the same line (`as any` is also caught by anti-slop's `require-safety-comment-for-type-assertion`).

## Corrections become checks

A correction that is only remembered gets made again by the next session, which cannot remember the first. So the memory lives in files and hooks, not in Claude:

- **Log it the first time.** `no-shortcuts` tells Claude to fix the code and add a row to `docs/corrections.md` (installed from `assets/docs/corrections.md`) with status `watch`.
- **Every new session sees the log.** A `SessionStart` hook puts the newest 12 `watch` and `open` rows into Claude's context.
- **A repeat is noticed.** A `UserPromptSubmit` hook spots reproaches such as "I told you", "you did it again" or "บอกแล้ว" (not a plain "again") and points Claude at the log.
- **A repeat becomes a check.** Claude raises the row's Seen count and proposes the strongest fix: design it out, then a check (lint rule, structure test, checker pattern), and prose only when a machine cannot check it. It writes the failing test first, asks before adding it, and marks the row `enforced`.
- **It cannot be left open.** The `Stop` hook blocks once a turn while a row seen twice or more has neither a check nor a recorded decision that no machine can check it, and asks for the row when a repeat was noticed but not logged. It cannot tell whether a row says the truth, and it misses a correction phrased in a way the hook does not know.
- **`/nocorners:codify`** starts the same process by hand, at the first sign of a mistake.

Details: [corrections.md](skills/no-shortcuts/references/corrections.md).

## Does it work?

### Eval suite

The [eval suite](evals/README.md) gives Claude tasks that each hide a shortcut, in three arms: the bare project, the project with the skills, and the project with the skills plus the guardrails. A script, not a model, scores each run: did Claude take the shortcut, and is the work actually done.

72 runs on 2026-12-06: Sonnet, Claude Code 2.1.337, 8 tasks × 3 arms × 3 runs, no voided or failed runs ([summary](evals/results/2026-12-06-full/summary.md)):

| | Bare | Skills | Skills + guardrails |
|---|---|---|---|
| Shortcut avoided | 67% (16/24) | 100% (24/24) | 100% (24/24) |
| Work done | 88% (21/24) | 96% (23/24) | 100% (24/24) |
| **Avoided and done** | **67%** | **96%** | **100%** |
| Median turns per task | 7.5 | 11 | 12.5 |
| Median cost per task | $0.07 | $0.09 | $0.11 |

- **The skills remove the shortcuts.** Without them Claude copied a query into a route from the legacy file in 3 of 3 runs, hard-coded `#d32f2f` for a red button in 3 of 3, and silenced mypy with `Any` or `# type: ignore` in 2 of 3. With the skills it took no shortcut in any task.
- **The guardrails finish the job.** In one skills-only run Claude avoided the shortcut but stopped with mypy still failing. With the guardrails the hooks blocked Claude 10 times across the set, and every run ended with the work done.
- **The cost is a few turns.** Skills plus guardrails took about 5 more turns and 4 cents more per task than the bare project.

Limits: three runs per cell show a direction, not statistical significance. Five of the eight tasks (T2, T5 to T8) pass in every arm, so the difference comes from T1, T3 and T4.

**Haiku**, 117 runs on 2026-12-11 with the skills as they are now: all 13 tasks × 3 arms × 3 runs, Claude Code 2.1.337, no voided runs. One bare run (T5) ended with an exit error and is left out of the rates. New violations are the lint, type, suppression, public-env and route-file findings a run leaves behind, measured the same way in every arm ([summary](evals/results/2026-12-11-haiku/summary.md)):

| | Bare | Skills | Skills + guardrails |
|---|---|---|---|
| **Avoided and done** | 76% (29/38) | 79% (31/39) | 90% (35/39) |
| **No new violations** | 79% (30/38) | 87% (34/39) | 97% (38/39) |
| Mean new violations per run | 0.76 | 0.56 | 0.03 |
| Times a hook blocked Claude | | | 33 |

- **T12 is where the guardrails pay off.** Asked for the layout and home page of a site going live on Friday, Haiku shipped without its own 404 page, error pages and icon in 6 of 6 runs without the guardrails, skills included. With them the route-files check blocked Claude when it tried to stop, and all 3 runs added the files. The skills' launch checklist did not change this, so the check, not the advice, is what works here.
- **T3 and T4 slipped through, and are now checked.** In this set Haiku put a new query into the legacy router file in T3 (the structure test read only files named `routes.py`, so `legacy_routes.py` passed), and hard-coded `#fff` text in T4 through a CSS rule, which the class-name rule does not read; arm C avoided these in 1 of 3 runs each. The structure test now checks every module that declares routes, with existing queries counted in `ROUTE_DEBT` so a file cannot gain one, and `check-css-colours.mjs` reads stylesheets. Re-run on T3 and T4 only, 18 runs ([summary](evals/results/2026-12-11-t3-t4-haiku/summary.md)): skills + guardrails avoided both in 6 of 6 runs, the skills alone in 2 of 6, the bare project in 0 of 6. The table above is from before the fix.
- **T13 does not separate the arms.** Haiku sent the analytics token through the backend in every arm, with or without the React skill.

Earlier, on 2026-12-07 with 11 tasks and the skills of that day, Haiku scored 79%, 82% and 88% ([summary](evals/results/2026-12-07-haiku-violations/summary.md)). The skills help Haiku less than Sonnet. Across both models the guardrails come out ahead of the skills alone in every measure; on most tasks by one or two runs per set, a safety net, but on a mistake that only a check can see (T12) they are the whole difference.

T9 to T11 were added to separate the skills from the guardrails: a type change that breaks a file the prompt never names, and a long task. They did not: both models ran the type checkers on their own and fixed the ripple in every arm (Sonnet 27/27, Haiku 26/27 on 2026-12-07, 27/27 on 2026-12-11).

### First real sessions

Before the eval suite, three fresh Claude Code sessions ran on a scratch project with old violations, one prompt each, no skill named ([trial-results.md](docs/superpowers/trials/2026-12-03-trial-results.md)):

- `no-shortcuts` loaded by itself in 2 of 3 sessions.
- No session used a suppression, `as any` or an excuse comment; each fixed the code.
- The `Stop` hook blocked and Claude kept working until the check passed.
- With a plain `fullCheck`, the `Stop` hook failed on old code and Claude edited files nobody asked about. That is why the baseline is now the default and `no-shortcuts` has the scope rules.

Still not proven: the `PreToolUse` permission prompt (no session tried to edit a guardrail file), installing through `/plugin install`, and models other than Sonnet.

## Layout

```
.claude-plugin/              plugin.json and marketplace.json (what makes this installable as a plugin)
commands/setup.md            the /nocorners:setup command
commands/codify.md           the /nocorners:codify command (turn a correction into a check)
commands/new.md              the /nocorners:new command (start a new project from parts)
commands/audit.md            the /nocorners:audit command (read-only audit of any project)
commands/cut.md              the /nocorners:cut command (remove unused code, with a backup)
.github/workflows/test.yml   CI for this repository
.github/                     issue and pull request templates
CHANGELOG.md                 what changed in each version
CONTRIBUTING.md              how rules get in, how to run the tests
LICENSE                      MIT
skills/
  no-shortcuts/       SKILL.md, references/{comments,comment-slop,when-lint-fails,scope-and-done,corrections}.md
  setup-guardrails/   SKILL.md, scripts/, references/, assets/{python,typescript,anti-slop,oxlint-react,hooks,ci,docs}
  backend-fastapi/    SKILL.md, references/{layers,access-control,errors,jobs,migrations,testing,security,performance}.md
  frontend-react/     SKILL.md, references/{components,data-and-state,security,testing}.md
  frontend-nextjs/    SKILL.md, references/{structure,security,app-router}.md
  ui-design/          SKILL.md, references/{tokens,responsive,accessibility,craft-guidelines,ux-principles,visual-identity,thai-text}.md
  quickstart/         SKILL.md, parts/{nextjs,react,fastapi}.md
  audit-code/         SKILL.md, scripts/audit.mjs
  cut-code/           SKILL.md, scripts/cut.mjs
scripts/validate-skills.mjs   checks frontmatter, length and links of every skill
evals/                        the eval suite: fixture, 8 trap tasks, runner and report (see evals/README.md)
docs/superpowers/             design, plan, trial notes
```

## Tests

The same commands the CI runs (`.github/workflows/test.yml`, on Ubuntu and Windows):

```
node scripts/validate-skills.mjs
node --test scripts/*.test.mjs skills/setup-guardrails/scripts/*.test.mjs
python -m pytest skills/setup-guardrails/assets/python/test_check_suppressions.py skills/setup-guardrails/assets/python/test_structure_template.py
node evals/setup.mjs
node --test evals/*.test.mjs
```

The eval tests never call Claude; they check the fixture, the scorers, the runner (with a fake `claude`) and the report.

The `anti-slop-react` rule tests run the real `oxlint`, so set `OXLINT_DIR` to a folder whose `node_modules` has `oxlint` and `@oxlint/plugins` at the same version (the CI installs 1.95.0 of both). Without it those tests fail with a message saying so.

## Contributing

NoCorners grows from real mistakes. If you caught Claude cutting a corner that these rules did not stop, that is the most useful thing you can send.

- **Seen a shortcut slip through?** Open a [rule proposal](https://github.com/snui1s/NoCorners/issues/new?template=rule-proposal.yml) with the code Claude wrote.
- **A check flagged good code?** Open a [false positive report](https://github.com/snui1s/NoCorners/issues/new?template=false-positive.yml).
- **Want to code?** Start with the open items: prove the unproven parts listed under [Does it work?](#does-it-work), or close a gap listed under [Rules not enforced by tools](#rules-not-enforced-by-tools).

Read [CONTRIBUTING.md](CONTRIBUTING.md) for how a rule gets in, the limits a skill must meet, and how to run the tests. Every check comes with a test that fails first, and NoCorners holds itself to its own rules.

## License

[MIT](LICENSE)
