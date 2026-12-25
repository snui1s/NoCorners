#!/usr/bin/env node
// The full check without Claude Code, for a terminal, a git hook, CI or another coding agent.
//   node .claude/hooks/guardrails/check.mjs                      run every check, exit 1 when one fails
//   node .claude/hooks/guardrails/check.mjs --install-git-hook   make every `git commit` run it first
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { CONFIG, explain, fullFailures } from "./run-checks.mjs";

/** The nearest folder, from `start` up, that has a guardrails config. */
export function projectRoot(start) {
  const folder = resolve(start);
  if (existsSync(join(folder, CONFIG))) return folder;
  return dirname(folder) === folder ? undefined : projectRoot(dirname(folder));
}

const git = (root, ...args) => execFileSync("git", ["rev-parse", ...args], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const quoted = (path) => `"${path.split("\\").join("/")}"`;

/** Writes the pre-commit hook. An existing one is left alone, and the line to add to it is returned instead. */
export function installGitHook(root) {
  let folder;
  let top;
  try {
    // --git-path follows core.hooksPath, which husky and similar tools set.
    folder = resolve(root, git(root, "--git-path", "hooks"));
    top = resolve(git(root, "--show-toplevel"));
  } catch {
    return { ok: false, message: "Not a git repository: run `git init` first." };
  }
  const script = relative(root, fileURLToPath(import.meta.url));
  const inside = relative(top, root);
  // Git runs the hook from the top of the repository; the project may be a folder below it.
  const line = `${inside === "" ? "" : `cd ${quoted(inside)} && `}node ${quoted(script)}`;
  const path = join(folder, "pre-commit");
  if (existsSync(path)) return { ok: false, message: `${path} exists and was left untouched. Add this line to it:\n${line}` };
  mkdirSync(folder, { recursive: true });
  writeFileSync(path, `#!/bin/sh\n# NoCorners: run the full check before a commit.\n${line}\n`, { mode: 0o755 });
  return { ok: true, message: `Installed ${path}. Every commit now runs the full check first.` };
}

function main(args) {
  const root = projectRoot(process.cwd());
  if (root === undefined) return { code: 2, message: `No ${CONFIG} here or in a folder above. Create it from guardrails.example.json, next to this script.` };
  if (args.includes("--install-git-hook")) {
    const { ok, message } = installGitHook(root);
    return { code: ok ? 0 : 1, message };
  }
  const failures = fullFailures(root);
  return failures.length === 0 ? { code: 0, message: "All checks passed." } : { code: 1, message: explain(failures) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { code, message } = main(process.argv.slice(2));
  (code === 0 ? console.log : console.error)(message);
  process.exit(code);
}
