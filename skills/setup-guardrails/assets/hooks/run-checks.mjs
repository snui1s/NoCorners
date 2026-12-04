#!/usr/bin/env node
// Claude Code hook: exit 2 blocks and feeds the message back to Claude.
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { execSync, spawnSync } from "node:child_process";
import { dirname, extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BLOCK = 2;
const MISSING_TOOL = /not recognized|not found|ENOENT|No such file/i;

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

function failure(command, run) {
  if (run.status === 127 || MISSING_TOOL.test(run.output)) {
    return { code: BLOCK, message: `Check tool is not installed or not found: \`${command}\`. Install the project dependencies (for example the .venv or node_modules), then retry.\n${run.output}` };
  }
  return { code: BLOCK, message: `\`${command}\` failed. Fix the code (see the no-shortcuts skill); do not suppress the check.\n${run.output}` };
}

export function runChecks({ mode, root, stdin }) {
  const payload = parse(stdin);
  // A stop hook that blocks again would loop forever, so once it has blocked it only reports.
  const alreadyBlocked = payload.stop_hook_active === true;

  const configPath = join(root, ".claude/guardrails.json");
  if (!existsSync(configPath)) {
    return { code: BLOCK, message: `Missing ${configPath}. Create it with {"fullCheck": "<command>", "fast": {"py": "<command with {files}>"}}; see .claude/hooks/guardrails/guardrails.example.json.` };
  }
  const config = JSON.parse(readFileSync(configPath, "utf8"));

  if (mode === "full") {
    if (!config.fullCheck) return { code: 0, message: "" };
    const run = execute(config.fullCheck, root);
    if (run.status === 0) return { code: 0, message: "" };
    const problem = failure(config.fullCheck, run);
    return alreadyBlocked ? { code: 0, message: `Still failing after the earlier block, not blocking again.
${problem.message}` } : problem;
  }

  const files = filesToCheck(payload, root).map((file) => resolve(root, file));
  for (const [extension, template] of Object.entries(config.fast ?? {})) {
    const matching = files.filter((file) => extname(file) === `.${extension}`);
    if (matching.length === 0) continue;
    const command = template.replaceAll("{files}", matching.map((file) => `"${file}"`).join(" "));
    const run = execute(command, root);
    if (run.status !== 0) return failure(command, run);
  }
  return { code: 0, message: "" };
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

/** Files whose modification time differs from the one recorded at the previous hook run. */
function changedSinceLastRun(root, session) {
  const name = String(session ?? "default").replace(/[^A-Za-z0-9_-]/g, "_") || "default";
  const statePath = join(root, STATE_FOLDER, `${name}.json`);
  let seen = {};
  try {
    seen = JSON.parse(readFileSync(statePath, "utf8")).seen ?? {};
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
  mkdirSync(dirname(statePath), { recursive: true });
  // Write then rename, so a reader never sees a half-written file.
  const temporary = `${statePath}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify({ seen: current }));
  renameSync(temporary, statePath);
  return Object.keys(current).filter((file) => current[file] !== seen[file]);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const mode = process.argv.includes("--full") ? "full" : "fast";
  const stdin = process.stdin.isTTY ? "" : readFileSync(0, "utf8");
  const result = runChecks({ mode, root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), stdin });
  if (result.message) console.error(result.message);
  process.exit(result.code);
}
