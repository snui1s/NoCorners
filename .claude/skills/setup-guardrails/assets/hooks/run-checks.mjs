#!/usr/bin/env node
// Claude Code hook: exit 2 blocks and feeds the message back to Claude.
import { existsSync, readFileSync } from "node:fs";
import { execSync, spawnSync } from "node:child_process";
import { extname, join, resolve } from "node:path";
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

  const edited = payload.tool_input?.file_path ?? changedFiles(root);
  const files = [edited].flat().filter(Boolean).map((file) => resolve(root, file));
  for (const [extension, template] of Object.entries(config.fast ?? {})) {
    const matching = files.filter((file) => extname(file) === `.${extension}`);
    if (matching.length === 0) continue;
    const command = template.replaceAll("{files}", matching.map((file) => `"${file}"`).join(" "));
    const run = execute(command, root);
    if (run.status !== 0) return failure(command, run);
  }
  return { code: 0, message: "" };
}

function changedFiles(root) {
  try {
    return execSync("git diff --name-only HEAD", { cwd: root, encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const mode = process.argv.includes("--full") ? "full" : "fast";
  const stdin = process.stdin.isTTY ? "" : readFileSync(0, "utf8");
  const result = runChecks({ mode, root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), stdin });
  if (result.message) console.error(result.message);
  process.exit(result.code);
}
