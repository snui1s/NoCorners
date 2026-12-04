#!/usr/bin/env node
// Claude Code PreToolUse hook: stop Claude from loosening the checks that constrain it.
// It never denies on its own: for a protected file it asks the user, who decides in the permission prompt.
import { existsSync, readFileSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Matched anywhere in the path, so apps/web/tools/oxlint/... is covered in a monorepo.
const PROTECTED_FOLDERS = ["/tools/guardrails/", "/tools/oxlint/", "/.claude/hooks/guardrails/"];
export const BASELINE_FILE = ".claude/guardrails-baseline.json";
const PROTECTED_EXACT = [".claude/guardrails.json", ".claude/settings.json", ".claude/settings.local.json", BASELINE_FILE];
const PROTECTED_NAMES = new Set([".oxlintrc.json", "oxlint.config.ts", "ruff.toml", ".ruff.toml", "mypy.ini", "guardrails.yml"]);
// tsconfig.json and its variants such as tsconfig.app.json or tsconfig.base.json.
const TSCONFIG = /^tsconfig(\.[\w-]+)?\.json$/;
// Recording a baseline accepts every current violation, so it is the user's call.
const BASELINE_INIT = /\bbaseline\.mjs["']?\s+init\b/;
const LINT_SECTION = /^\s*\[{1,2}tool\.(ruff|mypy)\b/;
// A heuristic: common ways a shell command writes a file. CI is the check that cannot be bypassed.
const WRITE_VERBS = /(\bsed\s+-\S*i|>>?|\btee\b|\bmv\b|\bcp\b|\brm\b|\bperl\s+-\S*i|\bgit\s+(checkout|restore|rm)\b|Set-Content|Out-File|Add-Content|Remove-Item|\bpython[0-9.]*\s+-c\b|\bnode\s+-e\b|\bdeno\s+eval\b|\bruby\s+-e\b)/;
// A patch can touch any file, and the command line does not say which.
const OPAQUE_WRITES = /\bgit\s+apply\b|\bpatch\s+-p\d/;

function parse(stdin) {
  try {
    return stdin.trim() === "" ? {} : JSON.parse(stdin);
  } catch {
    return {};
  }
}

function relativePath(root, file) {
  return relative(resolve(root), resolve(root, file)).replaceAll("\\", "/");
}

export function isProtected(rel, extra) {
  const withSlash = `/${rel}`;
  return (
    PROTECTED_EXACT.includes(rel) ||
    PROTECTED_NAMES.has(basename(rel)) ||
    TSCONFIG.test(basename(rel)) ||
    PROTECTED_FOLDERS.some((folder) => withSlash.includes(folder)) ||
    extra.some((entry) => rel === entry || rel.startsWith(entry.endsWith("/") ? entry : `${entry}/`))
  );
}

/** The ruff and mypy sections of a pyproject, the only parts of it that constrain Claude. */
export function lintSections(text) {
  const kept = [];
  let inside = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*\[/.test(line)) inside = LINT_SECTION.test(line);
    if (inside) kept.push(line.trim());
  }
  return kept.filter(Boolean).join("\n");
}

function proposedText(current, tool, input) {
  if (tool === "Write") return input.content ?? current;
  const edits = tool === "MultiEdit" ? (input.edits ?? []) : [input];
  return edits.reduce(
    (text, change) => (change.old_string === undefined ? text : text.replace(change.old_string, change.new_string ?? "")),
    current,
  );
}

function configuredExtras(root) {
  const path = join(root, ".claude/guardrails.json");
  try {
    return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")).protected ?? []) : [];
  } catch {
    return [];
  }
}

function ask(reason) {
  return { decision: "ask", reason };
}

export function decide({ root, stdin }) {
  const payload = parse(stdin);
  const tool = payload.tool_name;
  const input = payload.tool_input ?? {};
  const extra = configuredExtras(root);

  if (tool === "Bash") {
    const command = String(input.command ?? "");
    const names = [...PROTECTED_EXACT, ...PROTECTED_NAMES, ...PROTECTED_FOLDERS.map((f) => f.replaceAll(/^\/|\/$/g, "")), "pyproject.toml", "tsconfig", ...extra];
    if (BASELINE_INIT.test(command)) {
      return ask("This command records a new baseline, which accepts every violation that exists now. Confirm that the user wants it.");
    }
    if (WRITE_VERBS.test(command) && names.some((name) => command.includes(name))) {
      return ask("This command rewrites a guardrail file (lint, type or hook configuration). Confirm that the user wants the checks changed.");
    }
    if (OPAQUE_WRITES.test(command)) {
      return ask("This command applies a patch, which may change guardrail files without naming them. Confirm that the user wants it applied.");
    }
    return { decision: "allow", reason: "" };
  }

  const file = input.file_path ?? input.notebook_path;
  if (file === undefined) return { decision: "allow", reason: "" };
  const rel = relativePath(root, file);

  if (basename(rel) === "pyproject.toml") {
    const path = resolve(root, file);
    const current = existsSync(path) ? readFileSync(path, "utf8") : "";
    if (lintSections(proposedText(current, tool, input)) !== lintSections(current)) {
      return ask(`This edit changes the ruff or mypy settings in ${rel}. Confirm that the user wants the checks loosened or changed.`);
    }
    return { decision: "allow", reason: "" };
  }
  if (isProtected(rel, extra)) {
    return ask(`${rel} configures the guardrails that check Claude's work. Confirm that the user wants it changed.`);
  }
  return { decision: "allow", reason: "" };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const stdin = process.stdin.isTTY ? "" : readFileSync(0, "utf8");
  const result = decide({ root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), stdin });
  if (result.decision === "ask") {
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: result.reason } }));
  }
  process.exit(0);
}
