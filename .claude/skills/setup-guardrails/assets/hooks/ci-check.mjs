#!/usr/bin/env node
// CI check: a pull request that edits the guardrails themselves needs the `guardrails-change` label.
// Hooks can be disabled locally; this is the gate that cannot be skipped from a laptop.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";

import { isProtected, lintSections } from "./protect.mjs";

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

/** Protected files that the branch changed relative to `base`. */
export function protectedChanges({ root, base }) {
  const extra = extraProtected(root);
  const changed = git(root, ["diff", "--name-only", `${base}...HEAD`]).split(/\r?\n/).filter(Boolean);
  return changed.filter((file) => {
    if (basename(file) === "pyproject.toml") {
      let before = "";
      try {
        before = git(root, ["show", `${base}:${file}`]);
      } catch {
        before = "";
      }
      const after = existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : "";
      return lintSections(before) !== lintSections(after);
    }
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
