#!/usr/bin/env node
// CI check: a pull request that edits the guardrails themselves needs the `guardrails-change` label.
// Hooks can be disabled locally; this is the gate that cannot be skipped from a laptop.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";

import { BASELINE_FILE, isProtected, lintSections } from "./protect.mjs";

const LABEL = "guardrails-change";

function git(root, args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

function extraProtected(root) {
  try {
    return JSON.parse(readFileSync(join(root, ".claude/guardrails.json"), "utf8")).protected ?? [];
  } catch {
    return [];
  }
}

function before(root, base, file) {
  try {
    return git(root, ["show", `${base}:${file}`]);
  } catch {
    return "";
  }
}

function after(root, file) {
  return existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : "";
}

function countsIn(text) {
  try {
    return JSON.parse(text).counts ?? {};
  } catch {
    return {};
  }
}

/** The baseline goes down by itself as debt is fixed; only a higher count or a new entry needs review. */
function baselineRaised(previous, next) {
  const old = countsIn(previous);
  return Object.entries(countsIn(next)).some(([key, count]) => count > (old[key] ?? 0));
}

/** Protected files that the branch changed relative to `base`. */
export function protectedChanges({ root, base }) {
  const extra = extraProtected(root);
  const changed = git(root, ["diff", "--name-only", `${base}...HEAD`]).split(/\r?\n/).filter(Boolean);
  return changed.filter((file) => {
    if (basename(file) === "pyproject.toml") return lintSections(before(root, base, file)) !== lintSections(after(root, file));
    if (file === BASELINE_FILE) return baselineRaised(before(root, base, file), after(root, file));
    return isProtected(file, extra);
  });
}

export function evaluate({ hits, labels }) {
  if (hits.length === 0 || labels.includes(LABEL)) return { code: 0, message: "" };
  return {
    code: 1,
    message: `This pull request changes guardrail files:\n${hits.map((file) => `  - ${file}`).join("\n")}\nA reviewer must agree that the checks should change. Add the "${LABEL}" label to confirm.`,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const base = process.argv[2] ?? "origin/main";
  const labels = (process.env.PR_LABELS ?? "").split(",").map((label) => label.trim()).filter(Boolean);
  const result = evaluate({ hits: protectedChanges({ root: process.cwd(), base }), labels });
  if (result.message) console.error(result.message);
  process.exit(result.code);
}
