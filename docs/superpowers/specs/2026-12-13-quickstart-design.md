# Quickstart: design

Status: built. The decisions below are the original ones; what changed since is listed first.

## Changes since approval

- **Tools are checked before anything is generated** (`node` always, `npx` for a frontend, `uv` for `fastapi`), so a missing one never leaves a half-made project that the empty-folder check would then refuse. The empty-folder check allows what the system and Claude Code write on their own (`.DS_Store`, `.claude/`, editor folders).
- **No baseline is recorded for a skeleton**: with no violations `baseline.mjs check` passes without one, and `baseline.mjs init` is the user's call. The hooks (`.claude/settings.json`) are written last, after the full check passes; a refused write is reported, not worked around.
- **Two frontends**: the installer runs once per frontend folder, every frontend checker gets its own baseline `--tool` name, a second frontend of the same kind takes the next port (3001, 5174), and CORS allows exactly the frontends made (none for an API alone). `run-checks.mjs` gained per-folder `fast` entries so each frontend's files reach only its own lint run.
- **The route-table test** is rendered with the first owned resource, not in the skeleton.
- **Found by the trials and fixed in setup-guardrails**: the Python templates now fit ruff's default 88 columns and are fully typed for mypy strict; `install.mjs` warns when a frontend `tsconfig.json` would type-check the copied tools.
- **Trials**: each part was followed by hand, then `/nocorners:new` ran headless on Sonnet for `react nextjs fastapi`, `fastapi` alone and a folder that already had code. After the fixes, both builds finished with the full check passing, no baseline, no demo content and no commit; the folder with code was refused and pointed to `/nocorners:setup`.

## Intent

Someone installs NoCorners in an empty folder, types one command, and gets a new project that already follows every NoCorners skill and has the guardrails switched on. Today `/nocorners:setup` adds guardrails to a project that exists. A new project made with `create-next-app` or `uv init` breaks several rules from day one, so its first full check fails or its baseline starts with debt. A quickstart starts the project at zero.

More stacks will come later, so the quickstart is built from parts: each part is one piece of a stack, and adding a stack means adding a part.

## Goals

- `/nocorners:new <parts>` creates a project from the parts named, for example `/nocorners:new nextjs fastapi`, `/nocorners:new react fastapi` or `/nocorners:new fastapi`. With no parts named, Claude asks which ones.
- The first three parts are `nextjs` (Next.js App Router), `react` (Vite + React + TypeScript) and `fastapi` (FastAPI managed with uv). A part can be used alone, or with others.
- A bare skeleton (option A, chosen by the user): the folder layout from the skills, a home page with its route files, a `/health` endpoint, and the frontend showing the health result through the API client. There is no sample feature to delete.
- The cross-cutting pieces that are cheapest to get right on day one are in place from the start:
  - the one API client (frontend-react rule 1);
  - one error shape and its handler (backend-fastapi);
  - the env variable for the API's address;
  - CORS for the local frontend;
  - tests for `/health` and for the home page.
- Guardrails are installed through `setup-guardrails`. On the finished project:
  - The full check passes.
  - The baseline is empty. A violation in generated code is fixed, never baselined.
- Claude verifies before it reports:
  - the full check passes;
  - the frontend production build passes;
  - the tests pass;
  - both servers start, and the home page shows the health result.
- The final report lists what a finished app still needs and the skeleton leaves out (database, auth, deployment). This follows the launch checklist and "Done means".

## Non-goals

- No database, auth, background jobs or deployment config. The backend-fastapi skill covers each one when the first feature needs it.
- No fixed bundles. Combinations come from parts.
- Not for existing projects. If the folder already has code, Claude says so and points to `/nocorners:setup` instead.
- Claude does not commit. It runs `git init` only when the folder has no repository, and leaves the first commit to the user.

## Anti-goals

The quickstart has failed even if it runs, when any of these is true:

- The generated project fails its own full check, or needs a baseline on day one.
- It pins versions copied into the plugin, which go stale. The Next.js `reset` to `retry` change is an example.
- It contains demo code or placeholder content the user has to delete.
- It is a large template that duplicates rules the skills already state, so the two drift apart.

## Approaches

1. **Parts that compose (chosen).** Each part has one recipe file. Either side is optional, and a new stack is one new recipe, plus its skill and guardrails if NoCorners has none yet.
2. **Fixed bundles per combination**, such as `nextjs-fastapi`. Each one is easier to get exactly right, but the number of bundles grows with every frontend times every backend.
3. **Whole-project templates copied from the plugin.** Fast, and the same every time. But every file goes stale with each framework release, and the template repeats the skills.

The user chose 1. The two "how" calls below are mine.

## Decisions

- **Generators plus an overlay.** Each part runs the stack's official generator, non-interactively, so the project gets current versions:
  - `npx create-next-app@latest` with flags;
  - `npm create vite@latest -- --template react-ts`;
  - `uv init`, then `uv add`.

  Claude then changes the result to match the skills. The plugin keeps no copied project files, except where `setup-guardrails` already copies its tools.
- **Recipes point at the skills instead of repeating them.** A recipe says which skill section governs each step, for example "route files: frontend-nextjs rule 6 and `launch.md`". It holds only what is specific to scaffolding:
  - the generator command and its flags;
  - the files to add or remove;
  - the folder name;
  - how the part connects to the other parts;
  - how to run and verify the part.
- **Folders.** Frontend parts go in `web/` and the backend in `api/`. These names match the eval fixture and `install.mjs` detection. If two frontends are named, the second goes in `admin/` unless the user names its folder.
- **Shape of a recipe**: `skills/quickstart/parts/<part>.md` with fixed sections:
  - Kind (frontend or backend)
  - Folder
  - Generate
  - Shape it (steps, each pointing at a skill)
  - Connect (what it offers or needs: the API URL, CORS origin)
  - Run
  - Verify
- **Order in `quickstart/SKILL.md`:**
  1. Check that the folder is empty enough: only `.git`, a README, a licence or `.gitignore`.
  2. Generate each part.
  3. Shape each part.
  4. Connect the parts.
  5. Write the root README with run commands and a root `.gitignore`.
  6. Run `setup-guardrails` (`/nocorners:setup` steps).
  7. Verify.
  8. Report.

## Left to the builder

- The exact generator flags for each part. For `create-next-app` these are TypeScript, Tailwind, App Router, `src/` and no ESLint, because the guardrails use oxlint. Check them against the generator's current `--help` at build time.
- The backend's package layout for a skeleton with one endpoint. It must follow backend-fastapi layering (routes → service), so the first real feature copies the right shape.
- How the plugin's own tests check the recipes:
  - Every part file has the required sections.
  - `validate-skills` finds the links.
  - The command lists only parts that exist.
- One end-to-end trial run per combination before release, headless in a scratch folder. It uses subscription quota, so ask the user first.

## Adding a part later

1. Write `parts/<name>.md` with the same sections.
2. Make sure a NoCorners skill covers the stack. If not, write that first, plus guardrails support in `setup-guardrails`.
3. Add the part to the command's list and to the plugin's recipe test.
4. Run one end-to-end trial.
