#!/usr/bin/env node
// Claude Code hook: exit 2 blocks and feeds the message back to Claude.
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { execSync, spawnSync } from "node:child_process";
import { extname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { parseViolations } from "./baseline.mjs";
import { correctionProblems } from "./corrections-context.mjs";
import { STATE_FOLDER, statePath, writeState } from "./state.mjs";

export { statePath, writeState };

const BLOCK = 2;
const MISSING_TOOL = /not recognized|not found|ENOENT|No such file/i;
// Enough tries to fix what a check found; after that the stop hook reports instead of looping.
const MAX_STOP_BLOCKS = 3;
// Long output costs context and buries the first, most useful lines. Several failing checks share the total.
const MAX_OUTPUT_LINES = 20;
const MAX_TOTAL_LINES = 60;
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
  // The checkers read CLAUDE_PROJECT_DIR; a git hook or a terminal may carry the value of another project.
  const env = { ...process.env, CLAUDE_PROJECT_DIR: root };
  const run = spawnSync(command, { cwd: root, shell: true, encoding: "utf8", env });
  return { status: run.status ?? 1, output: `${run.stdout ?? ""}${run.stderr ?? ""}`.trim() };
}

function shorten(output, limit) {
  const lines = output.split(String.fromCharCode(10));
  if (lines.length <= limit) return output;
  const rest = lines.length - limit;
  return `${lines.slice(0, limit).join(String.fromCharCode(10))}\n... ${rest} more lines; fix these first, then run the check again to see the rest.`;
}

/** What one failing check says: that the tool is missing, or its output. */
function describe({ command, output, status, correction }, limit) {
  if (correction) return output;
  if (status === 127 || MISSING_TOOL.test(output)) {
    return `Check tool is not installed or not found: \`${command}\`. Install the project dependencies (for example the .venv or node_modules), then retry.\n${shorten(output, limit)}`;
  }
  return `\`${command}\` failed.\n${shorten(output, limit)}`;
}

/** One message for every failing check, so all of them can be fixed before the next try. */
export function explain(failures, untouched = []) {
  const limit = Math.min(MAX_OUTPUT_LINES, Math.max(5, Math.floor(MAX_TOTAL_LINES / failures.length)));
  const count = failures.length === 1 ? "" : `${failures.length} checks failed; every one is listed below, so fix them all before you try again. `;
  const scope = untouched.length === 0 ? "" : `\n${outOfScopeNote(untouched)}`;
  const advice = failures.every((failure) => failure.correction) ? "" : `Fix the code (see the no-shortcuts skill); do not suppress the check.${scope}\n`;
  return `${count}${advice}${failures.map((failure) => describe(failure, limit)).join("\n\n")}`;
}

const asList = (commands) => (Array.isArray(commands) ? commands : [commands]);

/** Runs every command, also after one fails, and returns the ones that failed. */
function failuresOf(commands, root) {
  return commands.map((command) => ({ command, ...execute(command, root) })).filter((run) => run.status !== 0);
}

/**
 * What the Stop hook, the git hook and CI all run. `askedAlready`: this stop was blocked before in the same turn, so open
 * corrections are left out; Claude has to be able to stop and ask the user about them.
 */
export function fullFailures(root, { session, askedAlready = false } = {}) {
  let config;
  try {
    config = readConfig(root);
  } catch (error) {
    return [{ command: `read ${CONFIG}`, status: 1, output: `No check ran: ${error.message}` }];
  }
  const checks = config.fullCheck ? failuresOf(asList(config.fullCheck), root) : [];
  const corrections = askedAlready ? [] : correctionProblems(root, session);
  return [...checks, ...corrections.map((output) => ({ command: "docs/corrections.md", status: 1, output, correction: true }))];
}

export const CONFIG = ".claude/guardrails.json";

function readConfig(root) {
  try {
    return JSON.parse(readFileSync(join(root, CONFIG), "utf8"));
  } catch (error) {
    throw new Error(`${CONFIG} cannot be read (${error.message}). Repair it.`, { cause: error });
  }
}

function outOfScopeNote(untouched) {
  const listed = untouched.slice(0, MAX_LISTED_FILES).join(", ");
  const more = untouched.length > MAX_LISTED_FILES ? ` and ${untouched.length - MAX_LISTED_FILES} more` : "";
  return `It fails in files not edited in this session: ${listed}${more}. If your change broke them (for example they use something you changed), fix that; editing them asks the user first. If they failed before your change, do not edit them to get past this check: stop and tell the user what fails and where.`;
}

/** Append one line per block to the stats log, so `stats.mjs` can show which rules Claude keeps hitting. */
function record(root, payload, hook, outcome, failures) {
  try {
    const rules = [...new Set(failures.flatMap(({ command, output }) => {
      const parsed = parseViolations(output, root).map((violation) => violation.rule);
      return parsed.length > 0 ? parsed : [`unparsed: ${/--tool\s+(\S+)/.exec(command)?.[1] ?? command.split(" ")[0]}`];
    }))];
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

/**
 * Claude Code reads any exit code but 0 and 2 as a broken hook and lets Claude carry on, so a crash here must block too.
 * It blocks a stop only once in a row: when the crash is not Claude's to repair, Claude has to be able to report it.
 */
export function runChecks({ mode, root, stdin }) {
  const payload = parse(stdin);
  try {
    return check({ mode, root, payload });
  } catch (error) {
    const message = `The guardrails hook crashed, so its checks did not run: ${error.message}`;
    // Exit 2 would throw away the user's message here.
    if (mode === "turn") return { code: 0, message };
    if (mode === "full" && payload.stop_hook_active === true) return { code: 0, message: `${message}\nNot blocking again. Tell the user that the work is unchecked, and why.` };
    return { code: BLOCK, message: `${message}\nRepair the cause if it is part of your work; otherwise tell the user.` };
  }
}

function check({ mode, root, payload }) {

  if (mode === "turn") {
    // A new message from the user: what they ask now may well be those files, so the last block no longer holds Claude back.
    rmSync(statePath(root, payload.session_id, "stop"), { force: true });
    return { code: 0, message: "" };
  }

  if (!existsSync(join(root, CONFIG))) {
    return { code: BLOCK, message: `Missing ${join(root, CONFIG)}. Create it with {"fullCheck": ["<command>"], "fast": {"py": ["<command with {files}>"]}}; see .claude/hooks/guardrails/guardrails.example.json.` };
  }

  if (mode === "full") {
    const failures = fullFailures(root, { session: payload.session_id, askedAlready: payload.stop_hook_active === true });
    if (failures.length === 0) {
      stopBlocks(root, payload, 0);
      return { code: 0, message: "" };
    }
    const failing = failingFiles(root, failures.filter((failure) => !failure.correction).map((failure) => failure.output).join("\n"));
    const message = explain(failures, notEdited(root, payload.session_id, failing));
    const blocks = stopBlocks(root, payload);
    if (blocks >= MAX_STOP_BLOCKS) {
      stopBlocks(root, payload, blocks, failing);
      record(root, payload, "stop", "released", failures);
      return { code: 0, message: `Still failing after blocking ${MAX_STOP_BLOCKS} times in a row, so not blocking again. Tell the user what is left.\n${message}` };
    }
    stopBlocks(root, payload, blocks + 1, failing);
    record(root, payload, "stop", "blocked", failures);
    return { code: BLOCK, message };
  }

  const files = filesToCheck(payload, root).map((file) => resolve(root, file));
  remember(root, payload.session_id, files);
  const commands = Object.entries(readConfig(root).fast ?? {}).flatMap(([extension, entry]) =>
    commandsFor(root, entry, files.filter((file) => extname(file) === `.${extension}`)).map(([template, own]) => template.replaceAll("{files}", own.map((file) => `"${file}"`).join(" "))),
  );
  const failures = failuresOf(commands, root);
  if (failures.length === 0) return { code: 0, message: "" };
  record(root, payload, "fast", "blocked", failures);
  return { code: BLOCK, message: explain(failures) };
}

/**
 * A fast entry is a command (or a list of them) for every matching file, or a map from folder to command(s), so that two
 * frontends each get only their own files (each has its own lint config and plugin copies). Files in no listed folder are skipped.
 */
function commandsFor(root, entry, files) {
  if (files.length === 0) return [];
  if (typeof entry === "string" || Array.isArray(entry)) return asList(entry).map((template) => [template, files]);
  const inside = (folder) => (file) => `${relativeTo(root, file)}/`.startsWith(`${folder.replace(/\/+$/, "")}/`);
  return Object.entries(entry)
    .flatMap(([folder, templates]) => asList(templates).map((template) => [template, files.filter(inside(folder))]))
    .filter(([, own]) => own.length > 0);
}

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
