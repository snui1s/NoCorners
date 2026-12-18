#!/usr/bin/env node
// Removes unused code that a tool can remove by itself, only after the project's own checks passed before and pass after.
// With no --apply it only shows what would go. With --apply it copies the project's files to a backup folder first, and puts them
// back if the checks fail. It never runs git, never installs anything into the project and never uses an unsafe fixer.
// Usage: node cut.mjs [folder] [--tools-dir DIR]
//        node cut.mjs [folder] --apply GROUP[,GROUP] --verify "COMMAND"
//        node cut.mjs --restore BACKUP_FOLDER
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";

import { OWN_TOOLS, SKIPPED, audit, defaultToolsDir, packageFolders, toolPaths } from "../../audit-code/scripts/audit.mjs";

const MAX_FILES = 20000;
const MAX_BYTES = 200 * 1024 * 1024;

/** What each group removes, which audit findings it covers, and what the user must still do by hand. */
export const GROUPS = {
  "unused-imports": {
    title: "Unused Python imports",
    codes: ["F401"],
    note: "ruff's safe fix only; `__init__.py` is left alone because an import there is often a re-export",
  },
  "unused-exports": {
    title: "Unused exports and exported types (TypeScript)",
    codes: ["unused-export", "unused-type"],
    note: "knip removes the `export` keyword; it does not delete the code",
  },
  "unused-files": {
    title: "Files nothing imports (TypeScript)",
    codes: ["unused-file"],
    note: "a file a framework loads by name can look unused; read each path first",
  },
  "unused-dependencies": {
    title: "Dependencies nothing imports",
    codes: ["unused-dependency", "unused-dev-dependency"],
    note: "edits package.json only; the lockfile is not updated, run your package manager yourself",
  },
};

const norm = (path) => path.split("\\").join("/");

export function backupRoot() {
  return process.env.NOCORNERS_CUT_BACKUPS ?? join(homedir(), ".nocorners", "cut-backups");
}

/** Every file the project owns, outside build output and dependencies, as paths relative to `root`. */
export function listFiles(root) {
  const files = [];
  const visit = (folder) => {
    for (const entry of readdirSync(folder)) {
      if (SKIPPED.includes(entry)) continue;
      const path = join(folder, entry);
      if (statSync(path).isDirectory()) visit(path);
      else files.push(norm(relative(root, path)));
    }
  };
  visit(root);
  return files;
}

const hashOf = (path) => createHash("sha1").update(readFileSync(path)).digest("hex");

/** Copies every file to `backupDir` and records its hash. Refuses a project too big to copy. */
export function takeBackup(root, backupDir) {
  const files = listFiles(root);
  const bytes = files.reduce((sum, file) => sum + statSync(join(root, file)).size, 0);
  if (files.length > MAX_FILES || bytes > MAX_BYTES) {
    throw new Error(`Too big to back up (${files.length} files, ${Math.round(bytes / 1048576)} MB). Cut a smaller folder.`);
  }
  const manifest = {};
  for (const file of files) {
    const target = join(backupDir, "files", file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(root, file), target);
    manifest[file] = hashOf(join(root, file));
  }
  writeFileSync(join(backupDir, "manifest.json"), JSON.stringify({ root, manifest }, null, 2));
  return manifest;
}

/** Files that differ from the backup: changed, deleted or newly created. */
export function changesSince(root, manifest) {
  const now = new Set(listFiles(root));
  const changed = [];
  const deleted = [];
  for (const [file, hash] of Object.entries(manifest)) {
    if (!now.has(file)) deleted.push(file);
    else if (hashOf(join(root, file)) !== hash) changed.push(file);
  }
  const created = [...now].filter((file) => manifest[file] === undefined);
  return { changed, deleted, created };
}

/** Puts the project back exactly as the backup holds it. */
export function restoreBackup(backupDir) {
  const { root, manifest } = JSON.parse(readFileSync(join(backupDir, "manifest.json"), "utf8"));
  const { changed, deleted, created } = changesSince(root, manifest);
  for (const file of [...changed, ...deleted]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(join(backupDir, "files", file), join(root, file));
  }
  for (const file of created) rmSync(join(root, file), { force: true });
  return { restored: changed.length + deleted.length, removed: created.length };
}

function shell(command, cwd) {
  const result = spawnSync(command, { cwd, shell: true, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { ok: result.status === 0, output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim() };
}

function tool(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

/** The findings each group covers, from an audit result. */
export function planFrom(findings) {
  return Object.entries(GROUPS).map(([id, group]) => ({
    id,
    ...group,
    items: findings.filter((finding) => group.codes.includes(finding.code) && !(id === "unused-imports" && /(?:^|\/)__init__\.py$/.test(finding.file))),
  }));
}

const excludes = () => [...SKIPPED, "__init__.py"].flatMap((name) => ["--extend-exclude", name]);

/** The real fixers. Each runs one tool's own safe fix; none passes an unsafe-fix flag. */
export function realFixers(toolsDir) {
  const paths = toolPaths(toolsDir);
  const knip = (root, types, extra = []) => {
    for (const folder of packageFolders(root)) {
      tool(process.execPath, [paths.knip, "--directory", folder, "--fix", "--fix-type", types, ...extra, "--no-progress"], folder);
    }
  };
  return {
    "unused-imports": (root) => tool(paths.ruff, ["check", "--isolated", "--no-cache", "--select", "F401", "--fix", "--no-unsafe-fixes", ...excludes(), "."], root),
    "unused-exports": (root) => knip(root, "exports,types"),
    "unused-files": (root) => knip(root, "files", ["--allow-remove-files"]),
    "unused-dependencies": (root) => knip(root, "dependencies"),
  };
}

/** What `ruff --diff` would change, which is exact; null when ruff is missing. */
export function importsDiff(root, toolsDir) {
  const { ruff } = toolPaths(toolsDir);
  if (!existsSync(ruff)) return null;
  const output = tool(ruff, ["check", "--isolated", "--no-cache", "--select", "F401", "--diff", "--no-unsafe-fixes", ...excludes(), "."], root).stdout;
  return output.replace(/\r?\n*Would fix .*$/s, "").trim();
}

/** A fixer works on the whole folder, but the audit leaves agent folders and NoCorners' own tools out; put those back as they were. */
export function keepOutOfScope(root, backupDir, manifest) {
  const { changed, deleted } = changesSince(root, manifest);
  for (const file of [...changed, ...deleted].filter((name) => OWN_TOOLS.test(name))) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(join(backupDir, "files", file), join(root, file));
  }
}

/**
 * Applies the named groups in a transaction: checks must pass before, the files are backed up, the fixers run, the checks
 * run again, and a failure puts everything back. `fixers` and `verify` are parameters so the restore path can be tested.
 */
export function applyGroups(root, ids, { verify, fixers, backupDir }) {
  const before = verify(root);
  if (!before.ok) return { status: "checks-failing-before", output: before.output };
  const manifest = takeBackup(root, backupDir);
  for (const id of ids) fixers[id](root);
  keepOutOfScope(root, backupDir, manifest);
  const changes = changesSince(root, manifest);
  const after = verify(root);
  if (!after.ok) {
    const restored = restoreBackup(backupDir);
    return { status: "restored", output: after.output, changes, restored };
  }
  return { status: "applied", changes, backupDir };
}

function render(plan, root, diff) {
  const lines = [`# Cut plan for ${norm(root)}`, "", "Nothing was changed. Apply a group with `--apply GROUP --verify \"COMMAND\"`.", ""];
  for (const group of plan) {
    const count = group.id === "unused-imports" && diff !== null ? (diff.match(/^@@/gm) ?? []).length : group.items.length;
    lines.push(`## ${group.id}: ${group.title}`, "", `${count} to cut. ${group.note}.`, "");
    for (const item of group.items) lines.push(`- ${item.file}:${item.line}: [${item.code}] ${item.message}`);
    if (group.id === "unused-imports" && diff) lines.push("", "```diff", diff, "```");
    lines.push("");
  }
  lines.push("Not cut, by design: unused functions and classes (no tool can remove them safely), unused variables (ruff's fix for them is unsafe), and debug leftovers (a CLI's print may be its real output).");
  return lines.join("\n");
}

function takeFlag(args, flag) {
  const at = args.indexOf(flag);
  if (at === -1) return undefined;
  const [, value] = args.splice(at, 2);
  return value;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const toolsDir = resolve(takeFlag(args, "--tools-dir") ?? defaultToolsDir());
  const restoreFrom = takeFlag(args, "--restore");
  if (restoreFrom !== undefined) {
    const result = restoreBackup(resolve(restoreFrom));
    console.log(`Restored ${result.restored} file(s) and removed ${result.removed} created file(s).`);
    process.exit(0);
  }
  const apply = takeFlag(args, "--apply");
  const verifyCommand = takeFlag(args, "--verify");
  const root = resolve(args[0] ?? ".");
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    console.error(`Not a folder: ${root}`);
    process.exit(2);
  }
  const plan = planFrom(audit(root, toolsDir).findings);
  if (apply === undefined) {
    console.log(render(plan, root, importsDiff(root, toolsDir)));
    process.exit(0);
  }
  const ids = apply.split(",").map((id) => id.trim()).filter(Boolean);
  const unknown = ids.filter((id) => GROUPS[id] === undefined);
  if (unknown.length > 0 || ids.length === 0) {
    console.error(`Unknown group: ${unknown.join(", ") || "(none)"}. Known: ${Object.keys(GROUPS).join(", ")}`);
    process.exit(2);
  }
  if (verifyCommand === undefined) {
    console.error('--apply needs --verify "COMMAND": the project\'s own checks, which must pass before and after.');
    process.exit(2);
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = join(backupRoot(), stamp);
  const result = applyGroups(root, ids, { verify: (folder) => shell(verifyCommand, folder), fixers: realFixers(toolsDir), backupDir });
  const names = (list) => (list.length > 0 ? list.map((file) => `  ${file}`).join("\n") : "  (none)");
  if (result.status === "checks-failing-before") {
    console.error(`The checks already fail before any cut, so a failure afterwards would prove nothing. Nothing was changed.\n${result.output}`);
    process.exit(3);
  }
  if (result.status === "restored") {
    console.error(`The checks failed after the cut. Everything was put back (${result.restored.restored} restored, ${result.restored.removed} removed).\n${result.output}`);
    process.exit(4);
  }
  const { changed, deleted, created } = result.changes;
  console.log(`Applied ${ids.join(", ")}. The checks passed before and after.\nChanged:\n${names(changed)}\nDeleted:\n${names(deleted)}\nCreated:\n${names(created)}`);
  console.log(`Backup of every file as it was: ${backupDir}\nUndo with: node ${norm(fileURLToPath(import.meta.url))} --restore ${norm(backupDir)}`);
  const left = planFrom(audit(root, toolsDir).findings).map((group) => `${group.id}: ${group.items.length}`);
  console.log(`Left after the cut: ${left.join(", ")}`);
}
