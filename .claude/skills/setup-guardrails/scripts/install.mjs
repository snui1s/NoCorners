#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PYTHON_DESTINATION = "tools/guardrails/python";
const HOOKS_DESTINATION = ".claude/hooks";
const REACT_DESTINATION = "tools/oxlint/anti-slop-react";
const TYPESCRIPT_DESTINATION = "tools/guardrails/typescript";
const IGNORED_DIRECTORIES = new Set(["node_modules", ".venv", ".git", ".next", "dist"]);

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
  const destinations = [HOOKS_DESTINATION, ...(python ? [PYTHON_DESTINATION] : []), ...(frontend ? [REACT_DESTINATION, TYPESCRIPT_DESTINATION] : [])];

  const existing = destinations.filter((destination) => existsSync(join(root, destination)));
  if (existing.length > 0) {
    return {
      ok: false,
      copied: [],
      skipped: [],
      message: `Refusing to overwrite ${existing.join(", ")}. Review the existing files, move them aside, then run again.`,
    };
  }

  const copied = [];
  const skipped = [];
  mkdirSync(join(root, HOOKS_DESTINATION), { recursive: true });
  cpSync(join(skillRoot, "assets/hooks"), join(root, HOOKS_DESTINATION), { recursive: true });
  copied.push(HOOKS_DESTINATION);

  if (python) {
    mkdirSync(join(root, PYTHON_DESTINATION), { recursive: true });
    cpSync(join(skillRoot, "assets/python"), join(root, PYTHON_DESTINATION), { recursive: true });
    copied.push(PYTHON_DESTINATION);
  } else {
    skipped.push("python guardrails: no pyproject.toml found");
  }
  if (frontend) {
    mkdirSync(join(root, REACT_DESTINATION), { recursive: true });
    cpSync(join(skillRoot, "assets/oxlint-react"), join(root, REACT_DESTINATION), { recursive: true });
    copied.push(REACT_DESTINATION);
    mkdirSync(join(root, TYPESCRIPT_DESTINATION), { recursive: true });
    cpSync(join(skillRoot, "assets/typescript"), join(root, TYPESCRIPT_DESTINATION), { recursive: true });
    copied.push(TYPESCRIPT_DESTINATION);
  } else {
    skipped.push("frontend guardrails: no package.json found");
  }

  return { ok: true, copied, skipped, message: "Installed." };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const result = install(process.argv[2] ?? process.cwd());
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  for (const path of result.copied) console.log(`copied  ${path}`);
  for (const line of result.skipped) console.log(`skipped ${line}`);
  console.log("Next: merge assets/hooks/settings.example.json into .claude/settings.json by hand, and create .claude/guardrails.json (see guardrails.example.json).");
}
