#!/usr/bin/env node
// Claude Code PreToolUse hook: stop Claude from loosening the checks that constrain it, from committing, pushing or
// changing a pull request unasked, and from editing files outside the task just to get past the stop hook.
// It never denies on its own: for a protected file or such a command it asks the user, who decides in the permission prompt.
import { existsSync, readFileSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { outsideTheTask } from "./run-checks.mjs";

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
// The no-shortcuts skill says Claude commits, pushes, merges and opens pull requests only when the user asks.
const GIT_ACTIONS = new Set(["commit", "push", "merge"]);
const GIT_REMOTE_ACTIONS = new Set(["rename", "set-url"]);
const GIT_OPTIONS_WITH_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--exec-path", "--config-env"]);
const PR_ACTIONS = new Set(["create", "edit", "merge", "ready", "close", "reopen"]);
const API_WRITE_FLAGS = new Set(["-f", "-F", "--field", "--raw-field", "--input"]);
const COMMAND_PREFIXES = new Set(["env", "command", "exec", "nohup", "sudo", "time"]);
const SHELLS = new Set(["bash", "sh", "zsh"]);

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

/** Split a shell command into simple commands (at ; & | ( ) and newlines outside quotes), each a list of words. */
export function simpleCommands(command) {
  const commands = [];
  let words = [];
  let word = null;
  let quote = null;
  const endWord = () => {
    if (word !== null) words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length > 0) commands.push(words);
    words = [];
  };
  for (let i = 0; i < command.length; i += 1) {
    const char = command[i];
    if (quote !== null) {
      if (char === quote) quote = null;
      else if (char === "\\" && quote === '"' && i + 1 < command.length) word += command[++i];
      else word += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      word ??= "";
    } else if (char === "\\" && i + 1 < command.length) {
      word = (word ?? "") + command[++i];
    } else if (/[;&|()\n]/.test(char)) {
      endCommand();
    } else if (/\s/.test(char)) {
      endWord();
    } else {
      word = (word ?? "") + char;
    }
  }
  endCommand();
  return commands;
}

function gitChangesHistory(args) {
  let i = 0;
  while (i < args.length && args[i].startsWith("-")) i += GIT_OPTIONS_WITH_VALUE.has(args[i]) ? 2 : 1;
  const action = args[i];
  return GIT_ACTIONS.has(action) || (action === "remote" && GIT_REMOTE_ACTIONS.has(args[i + 1]));
}

function ghChangesPullRequest(args) {
  if (args[0] === "pr") return PR_ACTIONS.has(args[1]);
  if (args[0] !== "api" || !args.some((arg) => /(^|\/)pulls([/?]|$)/.test(arg))) return false;
  const method = args.findIndex((arg) => arg === "-X" || arg === "--method");
  const inline = args.find((arg) => arg.startsWith("--method=") || /^-X[A-Za-z]/.test(arg));
  const verb = (method >= 0 ? args[method + 1] : inline?.replace(/^(--method=|-X)/, ""))?.toUpperCase();
  if (verb !== undefined) return verb !== "GET";
  return args.some((arg) => API_WRITE_FLAGS.has(arg) || [...API_WRITE_FLAGS].some((flag) => flag.startsWith("--") && arg.startsWith(`${flag}=`)));
}

/** Whether a shell command commits, pushes, merges, renames a remote or opens, edits or merges a pull request. */
export function changesSharedHistory(command) {
  return simpleCommands(command).some((words) => {
    let i = 0;
    while (i < words.length && (COMMAND_PREFIXES.has(words[i]) || /^\w+=/.test(words[i]))) i += 1;
    const program = basename(words[i] ?? "");
    const args = words.slice(i + 1);
    if (SHELLS.has(program) && args[0] === "-c" && args[1] !== undefined) return changesSharedHistory(args[1]);
    if (program === "git") return gitChangesHistory(args);
    if (program === "gh") return ghChangesPullRequest(args);
    return false;
  });
}

function ask(reason) {
  return { decision: "ask", reason };
}

function outOfScope(files) {
  return `The last full check failed in ${files}, which was not edited earlier in this session. Claude edits it only if its own change broke it or the user asked for it; old problems elsewhere are reported, not fixed on the side. Confirm that the user wants it changed.`;
}

/** A crash would let the call through unasked (Claude Code ignores a hook that exits with 1), so it asks the user instead. */
export function decide({ root, stdin }) {
  try {
    return judge(root, parse(stdin));
  } catch (error) {
    return ask(`The guardrails could not tell whether this is allowed (${error.message}). Confirm it yourself.`);
  }
}

function judge(root, payload) {
  const tool = payload.tool_name;
  const input = payload.tool_input ?? {};
  const extra = configuredExtras(root);

  if (tool === "Bash") {
    const command = String(input.command ?? "");
    const names = [...PROTECTED_EXACT, ...PROTECTED_NAMES, ...PROTECTED_FOLDERS.map((f) => f.replaceAll(/^\/|\/$/g, "")), "pyproject.toml", "tsconfig", ...extra];
    if (changesSharedHistory(command)) {
      return ask("This command commits, pushes, merges or changes a pull request. Claude does that only when the user asked for this exact step in this conversation. Confirm that the user wants it.");
    }
    if (BASELINE_INIT.test(command)) {
      return ask("This command records a new baseline, which accepts every violation that exists now. Confirm that the user wants it.");
    }
    if (WRITE_VERBS.test(command) && names.some((name) => command.includes(name))) {
      return ask("This command rewrites a guardrail file (lint, type or hook configuration). Confirm that the user wants the checks changed.");
    }
    if (OPAQUE_WRITES.test(command)) {
      return ask("This command applies a patch, which may change guardrail files without naming them. Confirm that the user wants it applied.");
    }
    const outside = WRITE_VERBS.test(command) ? outsideTheTask(root, payload.session_id).filter((file) => command.includes(file)) : [];
    if (outside.length > 0) return ask(outOfScope(outside.join(", ")));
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
  if (outsideTheTask(root, payload.session_id).includes(rel)) return ask(outOfScope(rel));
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
