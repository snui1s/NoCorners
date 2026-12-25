---
name: setup-guardrails
description: Install machine-enforced guardrails into a Next.js + FastAPI project so shortcuts are caught by tools, not memory. Use when starting a project, adding lint/type/structure checks, setting up Claude Code hooks that run checks after edits, or when asked to stop Claude using noqa, type ignore, any or lint disables. Ships the anti-slop Oxlint rules for TypeScript.
---

# Set up guardrails

Rules a machine can check must be enforced by a machine. This skill copies the checks into a project; see [no-shortcuts](../no-shortcuts/SKILL.md) for why.

Read the repository's agent instructions and `git status` first. Pre-existing uncommitted work stays untouched.

## 1. Copy the assets

From the target repository root:

```bash
node <skill-directory>/scripts/install.mjs
```

It copies `assets/python/` to `tools/guardrails/python/` next to the `pyproject.toml` it finds within two directory levels (for example `apps/api/tools/...` in a monorepo) and `assets/hooks/` to `.claude/hooks/guardrails/` (its own folder, so existing hooks are untouched). With a `package.json` it also copies anti-slop, the React plugin and the TypeScript checker next to that package (for example `apps/web/tools/...`). If it finds several packages it installs at the root and says so; pass `--web <folder>` or `--api <folder>` to choose. It never overwrites: a destination that already exists is skipped and reported, so you can run it again later (for example after adding the frontend). Review an existing destination yourself; do not delete it.

Complete when the command exits 0 and the copied and skipped lists match the repository's layout.

## 2. Python checks

Merge `tools/guardrails/python/ruff-additions.toml` and `mypy-additions.toml` into the project's `pyproject.toml`, keeping existing settings. The kept and dropped rules and their reasons are in `tools/guardrails/python/README.md`. For an existing project run the checks first and report the findings; fix them only when the user asked for cleanup. Never lower a rule to make the project pass.

Render the structure test: copy `test_structure.py.template` to `tests/test_structure.py`, replace `{{PACKAGE}}` with the package name and `{{VENDOR_SDKS}}` with a dict from SDK module to the only subpackage allowed to import it (use `{}` if none). Run it; a route module that already queries fails with its query sites listed. Only after the user accepts that as existing debt, add it to `ROUTE_DEBT` with the number of sites (for example `{"legacy_routes.py": 3}`): the file then may not gain a query, and the number goes down as queries move into services. The example `fullCheck` runs this test directly, not through the baseline (its debt is `ROUTE_DEBT`), so a route that gains a query blocks the Stop hook; in a monorepo run it from the API package. Settle `ROUTE_DEBT` with the user before the hooks go in, as with the baseline: otherwise the Stop hook fails on routes nobody touched. A structure test rendered before this count existed has `ROUTE_EXCEPTIONS`, a list of paths that were skipped whole: render the template again, and for each listed path run the new test, show the user its query sites, and put the path in `ROUTE_DEBT` with that number once they accept it.

The template assumes the `src/<package>` layout. For a flat layout (for example `app/` at the repository root), change `SRC` to that folder; the first test fails until it points at real code. In a route module (`routes.py`, or any file that imports `APIRouter` or `FastAPI`) it reports query builders however they are imported (`from sqlalchemy import select`, `sa.select(...)`), and database calls through a session (`db.execute`, `db.get`, `db.commit` and so on), where the session is a parameter annotated with a `Session` type or, without an annotation, named `db`, `db_session` or `session`. `request.session` and other `.get()` calls pass. If the project names its session differently, add the name to `SESSION_NAMES`.

For FastAPI projects also render `test_route_table.py.template` (placeholders `APP_IMPORT`, `APP_EXPR`, `TABLE_IMPORT`, `TABLE_NAME`, `OWNED_PARAMS`) so an endpoint with no row in the access test table fails a test. It needs a route that takes an owned resource id and an access test table to point at; a project with neither yet (a new skeleton) renders it with its first owned resource, and the report says so.

Complete when ruff, mypy, `check_suppressions.py` and the structure test have run and every failure is fixed or reported.

## Record a baseline (before the hooks)

Do this in every project. The default `guardrails.json` runs each checker through `baseline.mjs`, so only new violations fail and the count of old ones can only go down. Without it, the `Stop` hook fails on code the user never mentioned, and Claude edits unrelated files to get past it (all three trial sessions did).

```bash
node .claude/hooks/guardrails/baseline.mjs init --tool ruff -- ruff check . --output-format concise
node .claude/hooks/guardrails/baseline.mjs init --tool mypy -- mypy .
node .claude/hooks/guardrails/baseline.mjs init --tool py-suppressions -- python tools/guardrails/python/check_suppressions.py .
node .claude/hooks/guardrails/baseline.mjs init --tool oxlint -- npx oxlint --format unix .
node .claude/hooks/guardrails/baseline.mjs init --tool ts-suppressions -- node tools/guardrails/typescript/check-suppressions.mjs .
node .claude/hooks/guardrails/baseline.mjs init --tool tsc -- npx tsc --noEmit --pretty false
```

Once the hooks are in, running `init` asks the user first: a new baseline accepts every violation that exists now.

Use the same commands, with the project's own interpreters (see the note under Hooks), as in `guardrails.json`, and skip the languages the project lacks. Each checker keeps its own part of the baseline, named by `--tool`, so running `init` for one never erases another. Use the same `--tool` names as in `guardrails.json`. Without `--tool` the name is guessed from the command, skipping launchers such as `uv run`, `npx` or `python -m`. In a project with no violations `init` records an empty baseline, which is fine.

`init` writes `.claude/guardrails-baseline.json` (counts per checker, file and rule, no line numbers) and `.claude/known-debt.md`, and prints the worst files first: that list is the cleanup backlog, to fix in its own pull request. After that, `baseline.mjs check -- <command>` fails only when a count goes up or a new file or rule appears, and lowers the record when something is fixed, so it cannot come back. `--paths {files}` limits the comparison to the files just edited. The checker command must print `path:line: [CODE ]message` lines (ruff concise, mypy, `oxlint --format unix` and both suppression checkers do) or tsc's `path(line,col): error TSxxxx: message` (run tsc with `--pretty false`).

Commit the baseline and `known-debt.md`. Files listed in `known-debt.md` must not be copied as patterns; see the backend and frontend skills.
## 3. Hooks

Create `.claude/guardrails.json` from `.claude/hooks/guardrails/guardrails.example.json` (it already runs every checker through `baseline.mjs`; delete the commands for languages the project lacks) with the project's real commands (`fullCheck` and per-extension `fast` templates using `{files}`). Give both as lists, one checker per entry: every entry runs even when an earlier one fails, so Claude gets all the failures in one message. A single string joined with `&&` still works, but stops at the first failure, costs a round per checker, and can use up the three blocks below before the last checkers have run; split an old one. Keep `--tb=short` on the structure test: a full traceback pushes the file at fault past the output limit. The example runs the suppression checker through `.claude/hooks/guardrails/python.mjs`, which uses `$PYTHON` or the first of `python3`, `python` and `py -3` that really runs (on Windows `python` can be the Microsoft Store alias, which only prints "Python was not found"). The fast `ruff` command passes `--force-exclude`, because ruff checks a file named on the command line even when the config excludes it (`tools/guardrails`). `ruff` and `mypy` are called by bare name, which in a shell may resolve to a global install instead of the project's. Write the project's own: `uv run ruff check {files}`, or the virtualenv paths (`.venv/bin/ruff`, `.venv/bin/python`; on Windows `.venv\Scripts\ruff.exe`, `.venv\Scripts\python.exe`). Do the same for `mypy`, `npx` and `oxlint`, and in a monorepo run each command from the package that owns its config. With two frontends, make the `fast` entry for an extension a map from folder to command (`"tsx": {"web": "...", "admin": "..."}`): each command then gets only the files in its folder, since one Oxlint run cannot load both frontends' plugin copies. After editing, run one command by hand to confirm it finds the right tool.

Merge `.claude/hooks/guardrails/settings.example.json` into `.claude/settings.json` by hand: never overwrite the existing file, keep every existing hook, and show the user the merged result.

The `PostToolUse` hook checks each edited file; the `Stop` hook runs the full check and blocks Claude from stopping while it fails. A missing tool gives an install hint. Check output is cut to its first 20 lines, with a count of the rest. To stop Claude looping, the stop hook blocks at most 3 times in a row per session; after that it reports the failure without blocking, and Claude must tell the user what is left. The count starts again on a new user turn or when the check passes. Every block is appended to `.claude/.guardrails-state/stats.jsonl` with the rules that caused it; `node .claude/hooks/guardrails/stats.mjs` lists the rules Claude hits most and the most blocks in one session, which points at a rule whose message or skill text is unclear. Hook commands run through the platform shell (cmd.exe on Windows), so write them to work there.

More hooks and a CI gate close the ways Claude could loosen the checks instead of fixing the code, or copy old mistakes:

- `PreToolUse` runs `protect.mjs`. An edit to a guardrail file (`.claude/guardrails.json`, `.claude/guardrails-baseline.json`, `.claude/settings*.json`, `tools/guardrails/`, `tools/oxlint/`, the hook folder, `.oxlintrc.json`, `ruff.toml`, `mypy.ini`, any `tsconfig*.json`), to the ruff or mypy sections of any `pyproject.toml`, a shell command that rewrites one of them, or `baseline.mjs init`, makes Claude Code ask the user in the permission prompt. So does a command that commits, pushes, merges, renames a remote, or opens, edits or merges a pull request (`git`, `gh pr`, or `gh api` writing to `pulls`). It never denies by itself and never approves for the user. Add more paths in `guardrails.json` under `"protected"`. Ordinary `pyproject.toml` edits such as adding a dependency pass.
- Staying in scope: `run-checks.mjs` records the files each session edits (through an edit tool or a shell command). When the `Stop` hook fails, it names the failing files the session has not edited and tells Claude to report them, not fix them on the side. Until the user's next message (`UserPromptSubmit` runs `run-checks.mjs --turn`) or a passing check, `protect.mjs` asks the user before Claude edits one of those files or rewrites it from the shell. Claude's own change can break a file it never opened (a renamed function, a changed type), so these files are not skipped by the check: the user decides in the prompt. Files already changed in the working tree before the session's first shell command count as the session's own.
- `PostToolUse` also covers `MultiEdit`, `NotebookEdit` and `Bash`. After a shell command it checks the files that changed since the previous hook run (state in `.claude/.guardrails-state/`, one file per session, written atomically; add the folder to `.gitignore`), so `sed -i` cannot bypass the check.
- The `Stop` hook also reads `docs/corrections.md`. A correction seen twice or more blocks until it is `enforced`, or `open` with mechanism `prose` and the place of the rule, which is the user's decision. When a prompt read like a repeated correction and the log did not change, it asks for the row. Each blocks once per turn, so Claude can stop and ask.
- `SessionStart` and `UserPromptSubmit` run `corrections-context.mjs`. A new session gets the `watch` and `open` rows of `docs/corrections.md` (newest 12), so corrections carry across sessions. When a prompt reads like a repeated correction ("I told you", "you did it again", "บอกแล้ว"; plain "again" does not count), Claude gets one line pointing at the log. `/nocorners:codify` starts the same process by hand.
- `PostToolUse` on `Read` runs `debt-notice.mjs`. When Claude opens a file listed in the baseline, it adds one line to Claude's context: how many old violations the file has, its top rules, and not to copy its patterns. Once per file per session.
- `.github/workflows/guardrails.yml` runs `ci-check.mjs`, which fails a pull request that changes guardrail files unless it carries the `guardrails-change` label, and runs the full check. The baseline is the exception: its counts may go down without the label, since fixing debt lowers them; a higher count or a new entry needs it. Fill in the dependency-install steps. `CODEOWNERS.example` in the hook folder is a starting point for owner review.

The shell scan for `Bash` is a heuristic: it catches the common write verbs next to a protected path, not every way to write a file. CI is the check that cannot be skipped.

Complete when an injected violation (a bare `# noqa`) in a scratch file makes the hook exit 2 and removing it makes it exit 0.

### Another agent, or no agent

The hooks above are Claude Code's. Every checker is a plain script, so with Codex, Cursor or a person the same gate goes in git and CI: do steps 1, 2 and 4, write `.claude/guardrails.json` and record the baseline as above, skip `settings.json`, then run `node .claude/hooks/guardrails/check.mjs` (every check, exit 1 when one fails) and, for a run before every commit, the same with `--install-git-hook`.

The git hook follows `core.hooksPath` (husky) and never overwrites an existing `pre-commit`; it prints the line to add. It works next to the Claude Code hooks too; ask the user before installing it. It checks at commit time, not after each edit, and `git commit --no-verify` skips it, so keep the CI job: that one cannot be skipped. Tell the agent in `AGENTS.md` to run `check.mjs` before it says it is done.

Complete when `check.mjs` exits 1 with a bare `# noqa` in a scratch file and 0 without it.

## 4. Frontend

`install.mjs` copies three things when a `package.json` exists: the anti-slop plugin (`tools/oxlint/anti-slop/`, 18 generic rules plus the opt-in Effect rules, vendored in `assets/anti-slop`), the additive React plugin (`tools/oxlint/anti-slop-react/`) and the TypeScript suppression checker. Install the dependencies and merge the config as [references/frontend-oxlint-config.md](references/frontend-oxlint-config.md) describes. Provenance is in `tools/oxlint/anti-slop/UPSTREAM.md`; to pull in upstream changes use [references/anti-slop-update.md](references/anti-slop-update.md).

`tools/guardrails/typescript/check-suppressions.mjs` is also copied. It rejects what the lint rules do not: `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` without a reason, a lint disable without a rule name and a reason, `as any` and `as unknown as T`. Put it in `fullCheck` as well as the `fast` hook. The example `fullCheck` also runs `tsc --noEmit --pretty false`, so type errors cannot wait for CI.

`tools/guardrails/typescript/check-public-env.mjs` reports a client-side name that looks like a secret, in `.env*` files and in code. Client-side means a prefix the framework puts into the browser bundle: `NEXT_PUBLIC_`, `VITE_` (Vite's default `envPrefix`; pass a custom one with `--prefix`), `REACT_APP_`, `EXPO_PUBLIC_` or `GATSBY_`. It judges the last word after the prefix (`..._SECRET`, `..._PASSWORD`, `..._TOKEN`, `..._PRIVATE_KEY`, `..._SERVICE_ROLE_KEY`, `..._DATABASE_URL`), so `NEXT_PUBLIC_PASSWORD_MIN_LENGTH` passes. A token that is public by design, such as a Mapbox token, goes in `--allow NAME` in `guardrails.json`, where the user sees it. It runs in `fullCheck` only, since the `fast` hook matches by extension and `.env.local` has none it knows.

`tools/guardrails/typescript/check-css-colours.mjs` reports a literal colour in a `.css` or `.scss` declaration (`color: #fff`, `background: rgb(...)`, `border: 1px solid red`), which the class-name rule cannot see. Custom properties (`--bad: #b3261e`, Tailwind 4 `@theme`) are where colours are defined, so they pass, and so does a value that reads one with `var()`. Put it in `fullCheck` and add a `css` entry to `fast`, as the example does.

`tools/guardrails/typescript/check-route-files.mjs` reports the files a Next.js app is missing, which no lint rule can see: `not-found`, `error`, `global-error` and an `icon` (or `public/favicon.ico`) in the App Router folder (`app` or `src/app`, found in a monorepo too). Each missing file is one line against the app's `layout`, with what to add. `--require apple-icon,opengraph-image,robots,sitemap,manifest,loading` adds opt-in names for a public site; `--skip NAME` drops a default that does not apply, in `guardrails.json` where the user sees it. A folder with no App Router layout is ignored. It runs in `fullCheck` only, through the baseline like the others.

Optional: cloudflare's type-aware rules (`@cloudflare/oxlint-config`) catch floating promises and `@ts-ignore`, which anti-slop does not. They need a type-aware runner and the preset is young, so offer them and let the project opt in. Comparison: [references/frontend-base.md](references/frontend-base.md).

In a monorepo, run each frontend or Python command inside its package with `baseline.mjs --cwd <folder>`, as the Monorepos section of that reference shows.

Complete when Oxlint runs with both plugins registered and any findings in existing code are reported, not suppressed.

## Checklist

Report these as [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists) says.

- [ ] The installer exited 0, and its copied and skipped lists match the repository.
- [ ] No existing setting, hook or rule was removed or lowered.
- [ ] ruff, mypy, the suppression checkers, Oxlint and `tsc` ran, for the languages the project has.
- [ ] The structure test ran, and `ROUTE_DEBT` holds only what the user accepted.
- [ ] A baseline was recorded before the hooks, and the user knows the worst files.
- [ ] The user saw the merged `.claude/settings.json`.
- [ ] A bare `# noqa` in a scratch file made the hook exit 2, and removing it made it exit 0.
- [ ] The CI steps that install dependencies are filled in, or reported as open.
- [ ] Every step's "Complete when" line holds, or the reply says which does not.
