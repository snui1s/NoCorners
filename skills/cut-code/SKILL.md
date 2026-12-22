---
name: cut-code
description: Remove unused code that a tool can remove safely, with the project's own checks as proof. Use after an audit, or when asked to cut, remove or clean up unused imports, exports, files or dependencies. Dry-run by default, backs up every file first, and restores them if the checks fail. Never touches git, never installs anything into the project.
---

# Cut code

Remove what an audit found unused, only the parts a tool can remove by itself, and only with the project's own checks passing before and after.

## Rules

- Dry-run first. Show the plan and wait for the user's yes, per group. The diff the user approved is the one you apply.
- Never `--apply` without `--verify "COMMAND"`. The command is the project's own typecheck and tests. Find it in `package.json` scripts or `pyproject.toml`, say what it is, and ask before running it: running it can write into the project.
- If the checks already fail, stop. A failure after the cut would prove nothing.
- Never run git, never run an install in the project, never pass an unsafe-fix flag.
- Never commit, push or open a PR.

## Steps

1. Read the folder with `node <this skill>/scripts/cut.mjs <folder>`. It needs the tools the audit installs (`audit-code` skill). It changes nothing.
2. Show the user each group: what goes, and the note under it.
3. Find the project's checks and ask the user which command proves the project still works.
4. For each group the user approves: `node <this skill>/scripts/cut.mjs <folder> --apply GROUP --verify "COMMAND"`.
5. Read the result to the user: what changed, what was deleted, the backup folder, and the "Left after the cut" counts.
6. If it reports restored, say so plainly and show the failing output. Do not try another cut to get around it.
7. Undo, if the user wants it, with `node <this skill>/scripts/cut.mjs --restore BACKUP_FOLDER`.

## Groups

| Group | What it does | Still yours to do |
|---|---|---|
| `unused-imports` | ruff's safe fix removes unused Python imports, not in `__init__.py` | nothing |
| `unused-exports` | knip removes the `export` keyword from unused exports and types | delete the now-unused code by hand |
| `unused-files` | knip deletes files nothing imports | read each path: a framework may load it by name |
| `unused-dependencies` | knip edits `package.json` | update the lockfile with the project's package manager |

## Not cut, on purpose

- Unused functions and classes: vulture has no fix mode, and most of what it flags is registered by a framework. Report them and let the user decide.
- Unused variables: ruff's fix for them is unsafe.
- Debug leftovers: a command-line tool's print may be its real output.

If the project is too large to back up (20,000 files or 200 MB outside dependencies and build output), the script refuses. Cut a smaller folder.

## Checklist

Report these as [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists) says.

- [ ] The dry run was shown, and the user agreed to each group.
- [ ] The user agreed to the check command, and it passed before the cut.
- [ ] It passed again after the cut, or everything was put back and the reply says so.
- [ ] The diff holds only what the dry run showed.
- [ ] The reply says what the check command does not cover.
- [ ] The reply gives the backup folder and the undo command.
- [ ] A changed `package.json` came with a reminder to update the lockfile.
- [ ] Nothing was committed or installed in the project.
