#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IGNORED_DIRECTORIES = new Set(["node_modules", ".venv", ".git", ".next", "dist"]);
// The checker's own tests and local tool caches are not part of what a project should carry.
const NOT_INSTALLED = new Set(["test_check_suppressions.py", "__pycache__", ".ruff_cache", ".mypy_cache", ".pytest_cache", "node_modules"]);

export function isInstallable(path) {
  return !NOT_INSTALLED.has(basename(path));
}

const PYTHON = { destination: "tools/guardrails/python", source: "assets/python" };
const TYPESCRIPT = { destination: "tools/guardrails/typescript", source: "assets/typescript" };
const ANTI_SLOP = { destination: "tools/oxlint/anti-slop", source: "assets/anti-slop" };
const REACT = { destination: "tools/oxlint/anti-slop-react", source: "assets/oxlint-react" };
// Own folder, so projects that already keep hooks in .claude/hooks do not collide.
const CI = { destination: ".github/workflows/guardrails.yml", source: "assets/ci/guardrails.yml", file: true };
const DOCS = { destination: "docs/corrections.md", source: "assets/docs/corrections.md", file: true };
const HOOKS = { destination: ".claude/hooks/guardrails", source: "assets/hooks" };

function hasFile(root, fileName, depth = 2) {
  if (existsSync(join(root, fileName))) return true;
  if (depth === 0) return false;
  return readdirSync(root)
    .filter((entry) => !IGNORED_DIRECTORIES.has(entry))
    .map((entry) => join(root, entry))
    .filter((path) => statSync(path).isDirectory())
    .some((path) => hasFile(path, fileName, depth - 1));
}

export function install(target) {
  const root = resolve(target);
  const python = hasFile(root, "pyproject.toml");
  const frontend = hasFile(root, "package.json");
  const wanted = [HOOKS, CI, DOCS, ...(python ? [PYTHON] : []), ...(frontend ? [ANTI_SLOP, REACT, TYPESCRIPT] : [])];

  const copied = [];
  const skipped = [];
  for (const { destination, source, file } of wanted) {
    if (existsSync(join(root, destination))) {
      skipped.push(`${destination}: exists, left untouched (review it, move it aside, run again to replace)`);
      continue;
    }
    mkdirSync(file ? dirname(join(root, destination)) : join(root, destination), { recursive: true });
    cpSync(join(skillRoot, source), join(root, destination), {
      recursive: true,
      filter: isInstallable,
    });
    copied.push(destination);
  }
  if (!python) skipped.push("python guardrails: no pyproject.toml found");
  if (!frontend) skipped.push("frontend guardrails: no package.json found");

  if (copied.length === 0) {
    return { ok: false, copied, skipped, message: "Nothing installed: every destination already exists. Review the existing files first." };
  }
  return { ok: true, copied, skipped, message: "Installed." };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const result = install(process.argv[2] ?? process.cwd());
  for (const path of result.copied) console.log(`copied  ${path}`);
  for (const line of result.skipped) console.log(`skipped ${line}`);
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  console.log("Next: merge .claude/hooks/guardrails/settings.example.json into .claude/settings.json by hand, and create .claude/guardrails.json (see guardrails.example.json in the same folder).");
}
