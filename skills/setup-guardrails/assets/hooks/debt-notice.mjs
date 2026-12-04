#!/usr/bin/env node
// Claude Code PostToolUse hook for Read: code is what an agent copies, so say when a file is known debt.
import { readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { BASELINE_FILE } from "./protect.mjs";
import { statePath, writeState } from "./run-checks.mjs";

const TOP_RULES = 3;

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function debtOf(root, file) {
  const counts = parse(readText(join(root, BASELINE_FILE)))?.counts ?? {};
  const rules = [];
  for (const [key, count] of Object.entries(counts)) {
    const parts = key.split("::");
    if (parts.slice(1, -1).join("::") === file) rules.push({ rule: parts[parts.length - 1], count });
  }
  return rules.sort((a, b) => b.count - a.count || a.rule.localeCompare(b.rule));
}

function readText(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

/** The warning to add after Claude reads `file`, or "" when the file is clean or was already flagged this session. */
export function notice({ root, stdin }) {
  const payload = parse(stdin) ?? {};
  const path = payload.tool_input?.file_path;
  if (typeof path !== "string") return "";
  const file = relative(resolve(root), resolve(root, path)).split("\\").join("/");
  const rules = debtOf(root, file);
  if (rules.length === 0) return "";

  const state = statePath(root, payload.session_id, "notices");
  const warned = parse(readText(state))?.files ?? [];
  if (warned.includes(file)) return "";
  writeState(state, { files: [...warned, file] });

  const total = rules.reduce((sum, { count }) => sum + count, 0);
  const top = rules.slice(0, TOP_RULES).map(({ rule, count }) => `${rule} (${count})`).join(", ");
  return `Known debt: ${file} has ${total} violations the checks still allow for old code (${top}; see .claude/known-debt.md). Do not copy its patterns into new code or use it as an example.`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const stdin = process.stdin.isTTY ? "" : readFileSync(0, "utf8");
  const message = notice({ root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), stdin });
  if (message) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: message } }));
  process.exit(0);
}
