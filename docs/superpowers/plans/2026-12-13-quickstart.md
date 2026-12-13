# Quickstart Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/nocorners:new <parts>` creates a bare project from composable parts (`nextjs`, `react`, `fastapi`). The result follows every NoCorners skill and passes its own guardrails on day one.

**Architecture:**
- A new skill, `skills/quickstart/`, holds:
  - the order of work, in `SKILL.md`;
  - one recipe per part, in `parts/<part>.md`.
- A new command, `commands/new.md`, starts it.
- Recipes run the official generators, shape the result by pointing at existing skill sections, connect parts through fixed names, and end by running `setup-guardrails`.
- A Node test keeps the recipes, the skill's parts table and the command in step.

**Tech Stack:**
- The recipes are Markdown.
- The test runs on the Node test runner, like the other tests in `scripts/`.
- The generators the recipes use: `create-next-app`, `create-vite` (react-ts template), `uv`.

**Spec:** `docs/superpowers/specs/2026-12-13-quickstart-design.md`

## Global Constraints

- **Parts:** exactly `nextjs`, `react`, `fastapi` in this plan. `nextjs` and `react` are frontends; `fastapi` is the backend.
- **Folders:**
  - frontend parts: `web/`;
  - the backend: `api/`;
  - a second frontend: `admin/`, unless the user names its folder.
- **Recipe sections**, as `##` headings in this order: `Kind`, `Folder`, `Generate`, `Shape it`, `Connect`, `Run`, `Verify`.
- **Connection names:**
  - Endpoint: `GET /health` returns `{"status": "ok"}`.
  - API address: `NEXT_PUBLIC_API_URL` (Next.js) or `VITE_API_URL` (Vite), defaulting to `http://localhost:8000`.
  - Allowed origins: `CORS_ORIGINS`, comma-separated, defaulting to `http://localhost:3000,http://localhost:5173`.
  - Ports: API 8000, Next.js 3000, Vite 5173.
- **Error shape:** `{"error": {"code": "<machine_code>"}}` through one `ApiProblem` handler (backend-fastapi `errors.md`).
- **No pinned framework versions** in recipes. Generators run `@latest`.
- **Recipes point at skill sections** for every rule. They never restate a rule's text.
- **Bare skeleton only:**
  - no database, auth, jobs, deployment config, sample feature or placeholder content;
  - no commit; `git init` only when the folder has no repository.
- **Generated project at the end:**
  - the full check passes;
  - the baseline is empty;
  - the frontend build passes;
  - the tests pass;
  - both servers start, and the page shows the health result.
- **Running the generators:** the hand trials in this plan run them in the scratchpad. They download packages from npm and PyPI. The user approved this with the plan. Before the end-to-end run in Task 6, ask the user, because it uses their subscription quota.
- **Git:** do not commit or push unless the user says so in that turn. The "Commit" steps below are checkpoints to show the user, not commands to run.

## Review Focus

- **Folder already has code** (a `package.json`, `pyproject.toml` or `src/`): Claude stops and points to `/nocorners:setup`. Pinned in Task 1 (SKILL.md step 1) and checked in Task 6.
- **A part name that does not exist** (`/nocorners:new django`): Claude lists the parts that exist and asks. It does not improvise a recipe. Pinned in Task 1.
- **`uv`, `node` or `npx` missing:** Claude says what to install and stops. It does not install global tools itself. Pinned in each recipe's Generate section (Tasks 2–4).
- **A generator changes its flags or prompts** (an interactive question in a headless run): the recipe says to check `--help` and to pass every answer as a flag, so a run never waits on a prompt. Pinned in Tasks 2–4.
- **Two frontends named** (`nextjs react fastapi`): the second goes to `admin/`, and `CORS_ORIGINS` includes both dev origins. Pinned in Task 1 and the fastapi recipe's Connect section (Task 2).

---

### Task 1: Quickstart skill, command and recipe test

**Files:**
- Create: `skills/quickstart/SKILL.md`
- Create: `commands/new.md`
- Create: `scripts/quickstart.test.mjs`
- Create: `skills/quickstart/parts/fastapi.md`, `nextjs.md`, `react.md`. These are stubs with the seven headings, so the test can pass. Tasks 2–4 fill them in.

**Interfaces:**
- **Produces:**
  - **Parts table in `SKILL.md`:** under a heading `## Parts`, with rows of the form `` | [`<part>`](parts/<part>.md) | frontend|backend | `<folder>/` | ``.
  - **Recipe headings:** listed in Global Constraints.
  - **`commands/new.md`:** names every part as `` `<part>` ``.
  - **Test exports:** `scripts/quickstart.test.mjs` exports nothing. It reads the files.

- [ ] **Step 1: Write the failing test** `scripts/quickstart.test.mjs` with these tests:
  - `every_part_has_the_recipe_sections_in_order`. For each `skills/quickstart/parts/*.md`, the `##` headings, in order, equal `["Kind", "Folder", "Generate", "Shape it", "Connect", "Run", "Verify"]`.
  - `kind_is_frontend_or_backend`. The first non-empty line under `## Kind` is exactly `frontend` or `backend`.
  - `the_skill_lists_exactly_the_parts_that_exist`. The part names in the `## Parts` table equal the file names in `parts/`, and each row's kind matches that file's Kind.
  - `the_command_names_every_part`. `commands/new.md` contains `` `nextjs` ``, `` `react` `` and `` `fastapi` ``.
  - `recipes_pin_no_framework_versions`. No recipe contains `@\d` or `==\d`. Generators use `@latest`.

- [ ] **Step 2: Run it to make sure it fails**
  Run: `node --test scripts/quickstart.test.mjs`
  Expected: it fails, with ENOENT for `skills/quickstart/parts`.

- [ ] **Step 3: Write `skills/quickstart/SKILL.md`** (validate-skills: at most 120 lines and a description of at most 1024 characters).
  - **Frontmatter:**
    - `name: quickstart`;
    - a description that triggers on starting a new project, scaffolding, or "new Next.js / React / FastAPI app".
  - **Steps, in the spec's order:**
    1. Check the folder. Allowed: `.git`, `README*`, `LICENSE*`, `.gitignore`. Anything else means stop and point to `/nocorners:setup`.
    2. Resolve the parts. An unknown name means listing the parts and asking. Two frontends means the second one goes to `admin/`.
    3. Generate each part.
    4. Shape each part.
    5. Connect the parts, using the names from Global Constraints.
    6. Write a root `README.md` with each part's Run commands, and a root `.gitignore`.
    7. Run `git init` if there is no repository.
    8. Follow `setup-guardrails` to the end, with `ROUTE_DEBT` empty and no baseline entries.
    9. Run every part's Verify.
    10. Report what was made and what a finished app still lacks: database, auth, deployment, and each launch-checklist item not done.
  - **Parts table.**
  - **"Adding a part"**: a three-line note copied from the spec.
  - **Stubs:** create the three part stubs with the headings and the right Kind.

- [ ] **Step 4: Write `commands/new.md`.** Model it on `commands/setup.md`: a description, then "Use the `quickstart` skill…", the three parts, "do not commit or push", and `$ARGUMENTS`.

- [ ] **Step 5: Run the test and the validator**
  Run: `node --test scripts/quickstart.test.mjs && node scripts/validate-skills.mjs`
  Expected: the tests pass, and the validator prints nothing.

- [ ] **Step 6: Checkpoint.** Show the diff. Do not commit unless told.

### Task 2: `fastapi` part

**Files:**
- Modify: `skills/quickstart/parts/fastapi.md`

**Interfaces:**
- **Consumes:** the section headings and connection names from Global Constraints.
- **Produces, inside `api/`:**
  - the `GET /health` endpoint;
  - `CORS_ORIGINS`;
  - the `ApiProblem` handler;
  - the tests;
  - the run command `uv run fastapi dev` on port 8000 (or `uvicorn` if the `fastapi` CLI is not installed).

- [ ] **Step 1: Write the recipe.** Fill in each section:
  - **Generate:**
    - Check that `uv` exists. If it is missing, tell the user how to install it and stop.
    - Run `uv init --package api` (or the current equivalent, checked with `uv init --help`).
    - Run `uv add fastapi` and `uv add --dev pytest httpx ruff mypy`.
  - **Shape it**, each step with its skill link:
    - The package layout follows backend-fastapi `layers.md`: `/health` has a route module and a service function, so the first feature copies routes → service.
    - Add the `ApiProblem` handler and its single error shape from `errors.md`.
    - Add the app factory.
    - Add the pytest tests for `/health` and for one `ApiProblem` response (`testing.md`).
  - **Connect:**
    - Read `CORS_ORIGINS` (default from Global Constraints) and allow only those origins.
    - With two frontends, include both dev origins.
  - **Run:** the run command.
  - **Verify:**
    - `uv run pytest -q` passes.
    - `curl -s localhost:8000/health` prints `{"status":"ok"}`.

- [ ] **Step 2: Hand trial.** In a scratchpad folder:
  1. Follow the recipe word for word as a stranger would.
  2. Run its Verify section.
  3. Run `setup-guardrails`' structure test and the ruff and mypy checks from `guardrails.example.json`.

  Expected:
  - Verify passes.
  - ruff, mypy strict and the structure test all pass, with an empty baseline.

  Fix the recipe, not the trial folder, until a fresh trial passes.

- [ ] **Step 3: Run the recipe test**
  Run: `node --test scripts/quickstart.test.mjs`
  Expected: it passes.

- [ ] **Step 4: Checkpoint.** Show the diff.

### Task 3: `nextjs` part

**Files:**
- Modify: `skills/quickstart/parts/nextjs.md`

**Interfaces:**
- **Consumes:** `GET /health`, `NEXT_PUBLIC_API_URL`, and port 3000.
- **Produces:** inside `web/`, the API client module `src/lib/api-client/index.ts` with a `getHealth()` function.

- [ ] **Step 1: Write the recipe.**
  - **Generate:**
    - `npx create-next-app@latest web`, with every answer passed as a flag: TypeScript, Tailwind, App Router, `src/` directory, no ESLint, and the npm package manager. Check the flags with `--help` first.
  - **Shape it**, each step with its skill link:
    - Remove the generator's demo content and images. Keep no placeholder.
    - Make the home page a server component with one `<h1>` (the project name), the health result, and its title and description in metadata (frontend-nextjs rules 1 and 2, checklist item 3).
    - Add the route files and icon (frontend-nextjs rule 6 and `launch.md` starting files).
    - Add the API client from frontend-react `data-and-state.md`, with `getHealth()`.
    - Use tokens in `globals.css` (ui-design).
    - Add a test of the home page by role (frontend-react `testing.md`), using the test runner the project sets up: vitest with Testing Library.
  - **Connect:**
    - The API client reads `NEXT_PUBLIC_API_URL`.
    - Add `.env.example` with the default.
  - **Run:** `npm run dev` on port 3000.
  - **Verify:**
    - `npm run build` passes.
    - `npm test` passes.
    - With the API running, the home page shows the health result.

- [ ] **Step 2: Hand trial**, together with a fresh `fastapi` part, in a scratchpad folder.
  Expected:
  - Every Verify passes.
  - `setup-guardrails` installs with an empty baseline.
  - The full check passes, including `check-route-files`, `check-css-colours`, oxlint and tsc.

  Fix the recipe until a fresh trial passes.

- [ ] **Step 3: Run the recipe test.** Same command as Task 2. Expected: it passes.

- [ ] **Step 4: Checkpoint.** Show the diff.

### Task 4: `react` part (Vite)

**Files:**
- Modify: `skills/quickstart/parts/react.md`

**Interfaces:**
- **Consumes:** `GET /health`, `VITE_API_URL`, and port 5173.
- **Produces:** inside its folder, `src/lib/api-client/index.ts` with `getHealth()`.

- [ ] **Step 1: Write the recipe.**
  - **Generate:** `npm create vite@latest <folder> -- --template react-ts`, then `npm install`, then add Tailwind the way the current Tailwind docs say for Vite.
  - **Shape it:**
    - Remove the demo content.
    - Add the API client with `getHealth()`.
    - Load the health result through a small data hook built on the client. Do not fetch in `useEffect` directly (frontend-react `data-and-state.md`).
    - Handle the loading, error and empty states (ui-design UX principles).
    - Use tokens (ui-design).
    - Add vitest with Testing Library and a test by role.
  - **Connect:**
    - The API client reads `VITE_API_URL`.
    - Add `.env.example`.
  - **Run:** `npm run dev` on port 5173.
  - **Verify:**
    - `npm run build` passes.
    - `npm test` passes.
    - With the API running, the page shows the health result.

- [ ] **Step 2: Hand trial** with `react fastapi`, and once with `nextjs react fastapi` to check `admin/` and the two CORS origins.
  Expected: the same as Task 3, for each frontend.

- [ ] **Step 3: Run the recipe test.** Expected: it passes.

- [ ] **Step 4: Checkpoint.** Show the diff.

### Task 5: Docs and the website

**Files:**
- Modify: `README.md`
  - "six skills" becomes "seven skills" in the line-41 text and the heading.
  - Add a table row for `quickstart`.
  - Add a section `## 7. quickstart` with the command, the parts and what it leaves out.
  - Add `commands/new.md` to the file list.
  - Add `/nocorners:new` next to `/nocorners:setup` in the install text.
- Modify: `site/src/content/facts.ts`. Add a skills entry: `{ name: "quickstart", summary: "Starts a new project that already follows the rules." }`.
- Modify: `site/src/app/page.test.tsx`. Rename the test to `lists seven skills`, expecting `toHaveLength(7)`.
- Modify: `.claude-plugin/plugin.json`. Add `"quickstart"` to keywords.

- [ ] **Step 1: Change the site test to expect 7**, and run `npm test` in `site/`. Expected: it fails with 6 ≠ 7.
- [ ] **Step 2: Add the facts entry**, and run `npm test` again. Expected: it passes. Check any copy that says "six".
- [ ] **Step 3: Update `README.md` and `plugin.json`.** Run `grep -rn -i "six skills" README.md site/src`. Expected: nothing.
- [ ] **Step 4: Run the repo checks.**
  Run:
  - `node scripts/validate-skills.mjs`
  - `node --test scripts/*.test.mjs skills/setup-guardrails/scripts/*.test.mjs`
  - the repo full check

  Expected: all pass.
- [ ] **Step 5: Checkpoint.** Show the diff.

### Task 6: End-to-end run through the plugin

**Files:**
- Modify: the spec's Status line, which becomes "built", with any changes since approval listed first, as in the website spec.

- [ ] **Step 1: Ask the user** before running, because it uses quota. Then run headless in an empty scratchpad folder:
  ```
  claude -p "/nocorners:new nextjs fastapi" --plugin-dir <worktree> --permission-mode acceptEdits
  ```
  Use the same flags as the earlier install trial.
- [ ] **Step 2: Check the result yourself.**
  - Every Verify passes.
  - The full check passes.
  - `.claude/guardrails-baseline.json` has no entries.
  - No demo content: grep for the generators' demo strings, such as "Get started by editing" and "Vite + React".
- [ ] **Step 3: Run the existing-code case.** In a folder that has a `package.json`, `/nocorners:new nextjs` stops and points to `/nocorners:setup`.
- [ ] **Step 4: Fix any recipe gap the run shows**, re-run that part's hand trial, and update the spec's status.
- [ ] **Step 5: Report to the user.** Do not commit or push until told.
