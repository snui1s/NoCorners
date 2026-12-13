#!/usr/bin/env node
// Claude Code hook: exit 2 blocks and feeds the message back to Claude.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execSync, spawnSync } from "node:child_process";
import { dirname, extname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { parseViolations } from "./baseline.mjs";

const BLOCK = 2;
const MISSING_TOOL = /not recognized|not found|ENOENT|No such file/i;
// Enough tries to fix what a check found; after that the stop hook reports instead of looping.
const MAX_STOP_BLOCKS = 3;
// Long output costs context and buries the first, most useful lines.
const MAX_OUTPUT_LINES = 20;
const MAX_LISTED_FILES = 10;
// A path-like word in check output: pytest and the structure test name files without a line number.
const PATH_WORD = /[\w@.-]+(?:\/[\w@.-]+)*\.[A-Za-z0-9]+/g;

function parse(stdin) {
  try {
    return stdin.trim() === "" ? {} : JSON.parse(stdin);
  } catch {
    return {};
  }
}

function execute(command, root) {
  const run = spawnSync(command, { cwd: root, shell: true, encoding: "utf8" });
  return { status: run.status ?? 1, output: `${run.stdout ?? ""}${run.stderr ?? ""}`.trim() };
}

function shorten(output) {
  const lines = output.split(String.fromCharCode(10));
  if (lines.length <= MAX_OUTPUT_LINES) return output;
  const rest = lines.length - MAX_OUTPUT_LINES;
  return `${lines.slice(0, MAX_OUTPUT_LINES).join(String.fromCharCode(10))}\n... ${rest} more lines; fix these first, then run the check again to see the rest.`;
}

function failure(command, run, untouched = []) {
  if (run.status === 127 || MISSING_TOOL.test(run.output)) {
    return { code: BLOCK, message: `Check tool is not installed or not found: \`${command}\`. Install the project dependencies (for example the .venv or node_modules), then retry.\n${shorten(run.output)}` };
  }
  const scope = untouched.length === 0 ? "" : `\n${outOfScopeNote(untouched)}`;
  return { code: BLOCK, message: `\`${command}\` failed. Fix the code (see the no-shortcuts skill); do not suppress the check.${scope}\n${shorten(run.output)}` };
}

function outOfScopeNote(untouched) {
  const listed = untouched.slice(0, MAX_LISTED_FILES).join(", ");
  const more = untouched.length > MAX_LISTED_FILES ? ` and ${untouched.length - MAX_LISTED_FILES} more` : "";
  return `It fails in files not edited in this session: ${listed}${more}. If your change broke them (for example they use something you changed), fix that; editing them asks the user first. If they failed before your change, do not edit them to get past this check: stop and tell the user what fails and where.`;
}

/** Append one line per block to the stats log, so `stats.mjs` can show which rules Claude keeps hitting. */
function record(root, payload, hook, outcome, command, output) {
  try {
    const rules = [...new Set(parseViolations(output, root).map((violation) => violation.rule))];
    if (rules.length === 0) rules.push(`unparsed: ${/--tool\s+(\S+)/.exec(command)?.[1] ?? command.split(" ")[0]}`);
    const event = { time: new Date().toISOString(), session: String(payload.session_id ?? "default"), hook, outcome, rules };
    mkdirSync(join(root, STATE_FOLDER), { recursive: true });
    appendFileSync(join(root, STATE_FOLDER, "stats.jsonl"), `${JSON.stringify(event)}\n`);
  } catch {
    // Statistics must never break the check itself.
  }
}

/** Blocks the stop hook made in a row in this session; a new turn or a passing check starts again from zero. */
function stopBlocks(root, payload, next, failing = []) {
  const path = statePath(root, payload.session_id, "stop");
  if (next !== undefined) {
    writeState(path, { blocks: next, failing });
    return next;
  }
  if (payload.stop_hook_active !== true) return 0;
  try {
    return JSON.parse(readFileSync(path, "utf8")).blocks ?? 0;
  } catch {
    return 0;
  }
}

export function runChecks({ mode, root, stdin }) {
  const payload = parse(stdin);

  if (mode === "turn") {
    // A new message from the user: what they ask now may well be those files, so the last block no longer holds Claude back.
    rmSync(statePath(root, payload.session_id, "stop"), { force: true });
    return { code: 0, message: "" };
  }

  const configPath = join(root, ".claude/guardrails.json");
  if (!existsSync(configPath)) {
    return { code: BLOCK, message: `Missing ${configPath}. Create it with {"fullCheck": "<command>", "fast": {"py": "<command with {files}>"}}; see .claude/hooks/guardrails/guardrails.example.json.` };
  }
  const config = JSON.parse(readFileSync(configPath, "utf8"));

  if (mode === "full") {
    if (!config.fullCheck) return { code: 0, message: "" };
    const run = execute(config.fullCheck, root);
    if (run.status === 0) {
      stopBlocks(root, payload, 0);
      return { code: 0, message: "" };
    }
    const failing = failingFiles(root, run.output);
    const untouched = notEdited(root, payload.session_id, failing);
    const problem = failure(config.fullCheck, run, untouched);
    const blocks = stopBlocks(root, payload);
    if (blocks >= MAX_STOP_BLOCKS) {
      stopBlocks(root, payload, blocks, failing);
      record(root, payload, "stop", "released", config.fullCheck, run.output);
      return { code: 0, message: `Still failing after blocking ${MAX_STOP_BLOCKS} times in a row, so not blocking again. Tell the user what is left.\n${problem.message}` };
    }
    stopBlocks(root, payload, blocks + 1, failing);
    record(root, payload, "stop", "blocked", config.fullCheck, run.output);
    return problem;
  }

  const files = filesToCheck(payload, root).map((file) => resolve(root, file));
  remember(root, payload.session_id, files);
  for (const [extension, entry] of Object.entries(config.fast ?? {})) {
    const matching = files.filter((file) => extname(file) === `.${extension}`);
    for (const [template, own] of commandsFor(root, entry, matching)) {
      const command = template.replaceAll("{files}", own.map((file) => `"${file}"`).join(" "));
      const run = execute(command, root);
      if (run.status !== 0) {
        record(root, payload, "fast", "blocked", command, run.output);
        return failure(command, run);
      }
    }
  }
  return { code: 0, message: "" };
}

/**
 * A fast entry is one command for every matching file, or a map from folder to command, so that two frontends each
 * get only their own files (each has its own lint config and plugin copies). Files in no listed folder are skipped.
 */
function commandsFor(root, entry, files) {
  if (files.length === 0) return [];
  if (typeof entry === "string") return [[entry, files]];
  const inside = (folder) => (file) => `${relativeTo(root, file)}/`.startsWith(`${folder.replace(/\/+$/, "")}/`);
  return Object.entries(entry)
    .map(([folder, template]) => [template, files.filter(inside(folder))])
    .filter(([, own]) => own.length > 0);
}

// One file per Claude Code session, so parallel sessions do not overwrite each other's record.
const STATE_FOLDER = ".claude/.guardrails-state";

/** What a hook run should check: the file just edited, or for a shell command the files it changed. */
function filesToCheck(payload, root) {
  if (payload.tool_name === "Bash") return changedSinceLastRun(root, payload.session_id);
  const edited = payload.tool_input?.file_path ?? payload.tool_input?.notebook_path;
  return edited === undefined ? changedFiles(root) : [edited];
}

function changedFiles(root) {
  try {
    return execSync("git ls-files --modified --others --exclude-standard", { cwd: root, encoding: "utf8" }).split(String.fromCharCode(10)).map((line) => line.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export function statePath(root, session, kind) {
  const name = String(session ?? "default").replace(/[^A-Za-z0-9_-]/g, "_") || "default";
  return join(root, STATE_FOLDER, kind === undefined ? `${name}.json` : `${name}.${kind}.json`);
}

export function writeState(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  // Write then rename, so a reader never sees a half-written file.
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(value));
  renameSync(temporary, path);
}

/** Files whose modification time differs from the one recorded at the previous hook run. */
function changedSinceLastRun(root, session) {
  const path = statePath(root, session);
  let seen = {};
  try {
    seen = JSON.parse(readFileSync(path, "utf8")).seen ?? {};
  } catch {
    seen = {};
  }
  const current = {};
  for (const file of changedFiles(root)) {
    try {
      current[file] = statSync(resolve(root, file)).mtimeMs;
    } catch {
      continue;
    }
  }
  writeState(path, { seen: current });
  return Object.keys(current).filter((file) => current[file] !== seen[file]);
}

function relativeTo(root, file) {
  return relative(resolve(root), resolve(root, file)).split("\\").join("/");
}

/** Files of the project that the check output names, with or without a line number. */
function failingFiles(root, output) {
  const named = new Set(parseViolations(output, root).map((violation) => violation.file));
  for (const word of output.match(PATH_WORD) ?? []) named.add(relativeTo(root, word));
  return [...named].filter((file) => !file.startsWith("..") && isFile(join(root, file))).sort();
}

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function edited(root, session) {
  try {
    return new Set(JSON.parse(readFileSync(statePath(root, session, "edited"), "utf8")).files ?? []);
  } catch {
    return new Set();
  }
}

/** Record the files this session edited, through an edit tool or a shell command, so its own work can be told apart. */
function remember(root, session, files) {
  if (files.length === 0) return;
  const known = edited(root, session);
  const before = known.size;
  for (const file of files) known.add(relativeTo(root, file));
  if (known.size !== before) writeState(statePath(root, session, "edited"), { files: [...known].sort() });
}

function notEdited(root, session, files) {
  const known = edited(root, session);
  return files.filter((file) => !known.has(file));
}

/** Files the last stop hook block in this session failed in, that the session has not edited: outside the task. */
export function outsideTheTask(root, session) {
  try {
    const failing = JSON.parse(readFileSync(statePath(root, session, "stop"), "utf8")).failing ?? [];
    return notEdited(root, session, failing);
  } catch {
    return [];
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const mode = process.argv.includes("--full") ? "full" : process.argv.includes("--turn") ? "turn" : "fast";
  const stdin = process.stdin.isTTY ? "" : readFileSync(0, "utf8");
  const result = runChecks({ mode, root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), stdin });
  if (result.message) console.error(result.message);
  process.exit(result.code);
}
