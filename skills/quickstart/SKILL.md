---
name: quickstart
description: Start a new project from composable parts (nextjs, react with Vite, fastapi) that already follows the NoCorners skills and passes its guardrails on day one. Use when asked to start, scaffold, bootstrap or create a new app or project, a new Next.js, React or FastAPI app, or a frontend plus an API, in an empty folder. Not for a folder that already has code; use setup-guardrails there.
---

# Quickstart

A generator gives you a project that runs; it does not give you one that follows the rules. This skill runs each stack's official generator, shapes the result with the other NoCorners skills, connects the parts, and installs the guardrails, so the first full check passes with an empty baseline. It makes a bare skeleton: no database, auth, jobs, deployment or sample feature.

## Parts

| Part | Kind | Folder |
|---|---|---|
| [`nextjs`](parts/nextjs.md) | frontend | `web/` |
| [`react`](parts/react.md) | frontend | `web/` |
| [`fastapi`](parts/fastapi.md) | backend | `api/` |

Each recipe has the same sections: Kind, Folder, Generate, Shape it, Connect, Run, Verify. A recipe says which skill governs each step; read that skill section and follow it. Do not work from memory of the generator's defaults.

## Steps

1. **Check the folder.** Allowed: `.git`, `README*`, `LICENSE*`, `.gitignore`, and what the system and tools write on their own: `.DS_Store`, `.claude/`, `CLAUDE.md`, `AGENTS.md`, `.vscode/`, `.idea/`. Anything else (a `package.json`, `pyproject.toml`, `src/`, other code) means this is an existing project: stop, say so, and point to `/nocorners:setup` (the setup-guardrails skill).
2. **Resolve the parts.** Take them from the request. If none are named, ask which. A name that is not in the table: list the parts that exist and ask; do not improvise a recipe. Two frontends: the first goes in `web/`, the second in `admin/` unless the user names its folder.
3. **Check the tools, all before generating anything**, so a missing one never leaves a half-made project that step 1 would then refuse: `node` always (the guardrails and hooks run on it), `npx` for any frontend, `uv` for `fastapi`. If one is missing, say what to install and where, and stop. Do not install global tools yourself.
4. **Generate** each part, from the project root, with every answer passed as a flag so nothing waits on a prompt. Check the flags with the generator's `--help` first; they change between releases.
5. **Shape** each part as its recipe says. Remove every piece of the generator's demo content; leave no placeholder text or image.
6. **Connect** the parts. The names are fixed so the parts fit together:
   - `GET /health` returns `{"status": "ok"}`.
   - The frontend's API client reads `NEXT_PUBLIC_API_URL` (Next.js) or `VITE_API_URL` (Vite); default `http://localhost:8000`. Each frontend has an `.env.example` with it.
   - The API allows the origins in `CORS_ORIGINS` (comma-separated); its default is exactly the dev origins of the frontends made, none for an API alone.
   - Ports: API 8000, Next.js 3000, Vite 5173. A second frontend of the same kind takes the next port (3001, 5174).
7. **Root files.** A `README.md` that says what each folder is and gives each part's Run commands; a root `.gitignore` for anything the parts' own ignore files do not cover (`.env`, `.claude/.guardrails-state/`, and `__pycache__/`, since `uv init --vcs none` writes no ignore file).
8. **Git.** Run `git init` if there is no repository. Do not commit: the first commit is the user's.
9. **Guardrails.** Follow [setup-guardrails](../setup-guardrails/SKILL.md), with these differences for a fresh skeleton:
   - Run its installer once per frontend, naming the folders, because with two `package.json` files and no `--web` it installs the frontend tools at the root: `install.mjs --web web --api api`, then `install.mjs --web admin` for a second frontend.
   - There is no debt, so there is no baseline to record: do not run `baseline.mjs init` (it accepts every current violation, and the guard asks the user before it runs). `baseline.mjs check` passes without a baseline file when nothing is wrong. `ROUTE_DEBT` stays `{}`. A violation in the generated code is fixed, never baselined or suppressed.
   - Run each frontend's checkers from its own folder (`--cwd web`, `--cwd admin`). With two frontends give every frontend checker its own `--tool` name (`oxlint-web`, `oxlint-admin`, `tsc-admin`, and so on), because two runs under one name would each count the other's files as fixed, and make each frontend extension in `fast` a map from folder to command.
   - Write `.claude/settings.json` (the hooks) last, after the full check passes. It is a guardrail file: show the user the merged content, and if writing it is refused, leave it, report the content, and do not work around the refusal.
10. **Verify** every part as its recipe says, then the full check from `.claude/guardrails.json`. Start the API and each frontend and confirm the page shows the health result. Stop the servers you started.
11. **Report.** The parts and folders, the generator versions that ran, and the commands to run it. Then what a finished app still needs that the skeleton leaves out: a database and migrations, auth, deployment, and each launch-checklist item not done ([frontend-nextjs launch checklist](../frontend-nextjs/references/launch.md)). See "Done means" in [scope-and-done](../no-shortcuts/references/scope-and-done.md).

## Adding a part

1. Write `parts/<name>.md` with the same sections, pointing at skill sections instead of restating rules.
2. A NoCorners skill must cover the stack, with guardrails support in setup-guardrails; write those first if they are missing.
3. Add the part to the table above and to `commands/new.md`, then run one end-to-end trial.

## Checklist

Report these as [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists) says.

- [ ] The folder was empty, and every tool was there, before anything was generated.
- [ ] No demo content of the generators is left.
- [ ] The fixed names and ports in step 6 are used, and each part has its `.env.example`.
- [ ] Every recipe's Verify section passes.
- [ ] The full check passes with no baseline and nothing suppressed.
- [ ] The page showed the health result with the servers running, and they were stopped after.
- [ ] The user saw `.claude/settings.json` before it was written.
- [ ] The report lists what a finished app still needs.
- [ ] Nothing was committed.
