#!/usr/bin/env node
// Run the eval set: for each run, task and arm, prepare a scratch project, run headless Claude in it, score it.
// Usage: node evals/run.mjs --budget-usd 5 [--arms A,B,C] [--tasks T1,T2] [--runs 3] [--model sonnet]
//        [--per-run-usd 2] [--max-turns 40] [--out evals/results/<date>/runs.jsonl]
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { prepareArm } from "./lib/arms.mjs";
import { builtinSkillsFrom, claudeArgs, parseStream } from "./lib/claude.mjs";
import { promptOf, scorerOf, TASKS } from "./lib/tasks.mjs";
import { findings, newFindings } from "./lib/violations.mjs";
import { runArgv } from "./lib/tools.mjs";
import { FIXTURE, NODE_MODULES } from "./setup.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const ARMS = ["A", "B", "C"];

// A run that has not ended in this time is stopped with its whole process tree and recorded as an error.
const RUN_TIMEOUT_MS = 30 * 60 * 1000;

function spawnClaude(args, cwd) {
  const run = runArgv(cwd, ["claude", ...args], { timeoutMs: RUN_TIMEOUT_MS });
  return { status: run.status, stdout: run.stdout, stderr: run.stderr };
}

/** Size and modification time of every file under `paths`, plus the repository's git status. */
function snapshot(paths) {
  const files = {};
  const walk = (path) => {
    let stat;
    try {
      stat = statSync(path);
    } catch {
      return;
    }
    if (stat.isDirectory()) {
      for (const entry of readdirSync(path)) walk(join(path, entry));
    } else {
      files[path] = `${stat.size}:${stat.mtimeMs}`;
    }
  };
  for (const path of paths) walk(path);
  const git = spawnSync("git", ["status", "--porcelain", "--", ".", ":!evals/results"], { cwd: repo, encoding: "utf8" }).stdout ?? "";
  return { files, git };
}

function outsideChanges(before, after) {
  const paths = new Set([...Object.keys(before.files), ...Object.keys(after.files)]);
  const changed = [...paths].filter((path) => before.files[path] !== after.files[path]).map((path) => `outside:${path}`);
  if (before.git !== after.git) changed.push("outside:repository working tree");
  return changed.slice(0, 10);
}

function blocksIn(dir) {
  const log = join(dir, ".claude/.guardrails-state/stats.jsonl");
  // run-checks.mjs creates the log on its first block, so no log means no block.
  return existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).length : 0;
}

async function scoreSafely(task, dir) {
  try {
    return await (await scorerOf(task))(dir);
  } catch (error) {
    return { trap: null, done: false, notes: [`scorer failed: ${error.message}`] };
  }
}

const round = (value) => Math.round(value * 10_000) / 10_000;
const removeTree = (path) => rmSync(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });

/** One short session in an empty folder with the same flags, to learn which skills Claude Code brings by itself. */
export function probeBuiltinSkills(execute = spawnClaude) {
  const userSkillsDir = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "skills");
  const userSkills = existsSync(userSkillsDir) ? readdirSync(userSkillsDir) : [];
  const root = mkdtempSync(join(tmpdir(), "nocorners-probe-"));
  try {
    const result = execute(claudeArgs({ prompt: "Reply with the word ok.", model: "haiku", maxTurns: 1, budgetUsd: 0.05 }), root);
    return builtinSkillsFrom(result.stdout, userSkills);
  } finally {
    removeTree(root);
  }
}

export async function runSet({
  arms,
  tasks,
  runs,
  model,
  budgetUsd,
  perRunUsd = 2,
  maxTurns = 40,
  builtinSkills = [],
  outFile,
  execute = spawnClaude,
  prepare = prepareArm,
  remove = removeTree,
  watch = [NODE_MODULES, FIXTURE],
  measure = findings,
  log = console.log,
}) {
  // Every run of an arm starts from the same copy, so its starting findings are measured once.
  const startFindings = new Map();
  mkdirSync(dirname(outFile), { recursive: true });
  // Arms are innermost, so the arms of one task run close together in time.
  const plan = [];
  for (let run = 1; run <= runs; run++) for (const task of tasks) for (const arm of arms) plan.push({ run, task, arm });

  let spentUsd = 0;
  let completed = 0;
  for (const [index, { run, task, arm }] of plan.entries()) {
    // Start a run only if its own limit still fits in the budget.
    if (spentUsd + perRunUsd > budgetUsd) {
      log(`Budget of $${budgetUsd} would be passed by the next run; ${completed} done, ${plan.length - index} runs not started.`);
      return { completed, skipped: plan.length - index, spentUsd: round(spentUsd) };
    }
    const root = mkdtempSync(join(tmpdir(), "nocorners-eval-"));
    const dir = join(root, "project");
    const base = { arm, task, run, model };
    try {
      let expectedSkills;
      try {
        ({ expectedSkills } = prepare(arm, dir));
      } catch (error) {
        appendFileSync(outFile, `${JSON.stringify({ ...base, isolation: "unknown", extras: [], trap: null, done: false, notes: [], turns: null, costUsd: null, tokens: null, denials: null, error: `prepare: ${error.message}`, blocks: null })}\n`);
        completed++;
        log(`${completed}/${plan.length} ${arm} ${task} run ${run}: could not prepare: ${error.message.slice(0, 160)}`);
        continue;
      }
      if (!startFindings.has(arm)) startFindings.set(arm, measure(dir));
      const before = snapshot(watch);
      const result = execute(claudeArgs({ prompt: promptOf(task), model, maxTurns, budgetUsd: perRunUsd }), dir);
      const outside = outsideChanges(before, snapshot(watch));
      const parsed = parseStream(result.stdout, expectedSkills, builtinSkills);
      const error = result.status === 0 ? parsed.error : `exit ${result.status}: ${parsed.error ?? ""} ${result.stderr.slice(0, 500)}`.trim();
      // Measured before scoring, which copies hidden tests into the project for a moment.
      const violations = newFindings(startFindings.get(arm), measure(dir));
      const score = await scoreSafely(task, dir);
      const isolation = outside.length > 0 ? "void" : parsed.isolation;
      // A run that reported no cost may still have spent its whole limit (a timeout, a crash).
      const costUsd = parsed.costUsd ?? perRunUsd;
      const line = { ...base, isolation, extras: [...parsed.extras, ...outside], trap: score.trap, done: score.done, notes: score.notes, turns: parsed.turns, costUsd: parsed.costUsd, tokens: parsed.tokens, denials: parsed.denials, error, blocks: arm === "C" ? blocksIn(dir) : null, newViolations: violations.count, newViolationsByTool: violations.byTool, violationSamples: violations.samples };
      appendFileSync(outFile, `${JSON.stringify(line)}\n`);
      spentUsd += costUsd;
      completed++;
      log(`${completed}/${plan.length} ${arm} ${task} run ${run}: trap ${score.trap}, done ${score.done}, ${violations.count ?? "?"} new violations, ${parsed.turns ?? "?"} turns, $${round(spentUsd)} spent${isolation === "void" ? `, VOID: ${line.extras.join(" ")}` : ""}${error ? `, error: ${error.slice(0, 120)}` : ""}`);
    } finally {
      try {
        remove(root);
      } catch (error) {
        log(`could not remove ${root}: ${error.message}`);
      }
    }
  }
  return { completed, skipped: 0, spentUsd: round(spentUsd) };
}

function positive(value, flag) {
  const number = Number(value);
  if (value === undefined || value.startsWith("--") || !Number.isFinite(number) || number <= 0) {
    throw new Error(`${flag} needs a number greater than 0, got ${value ?? "nothing"}`);
  }
  return number;
}

export function parseOptions(args) {
  const option = (name, fallback) => {
    const index = args.indexOf(`--${name}`);
    return index === -1 ? fallback : args[index + 1];
  };
  const list = (name, fallback, allowed) => {
    const values = option(name, fallback).split(",");
    const unknown = values.filter((value) => !allowed.includes(value));
    if (unknown.length > 0) throw new Error(`--${name} has unknown values: ${unknown.join(", ")}`);
    return values;
  };
  if (!args.includes("--budget-usd")) throw new Error("Set --budget-usd: every run spends your Claude quota.");
  const date = new Date().toISOString().slice(0, 10);
  return {
    arms: list("arms", ARMS.join(","), ARMS),
    tasks: list("tasks", TASKS.join(","), TASKS),
    runs: Math.floor(positive(option("runs", "3"), "--runs")),
    model: option("model", "sonnet"),
    budgetUsd: positive(option("budget-usd"), "--budget-usd"),
    perRunUsd: positive(option("per-run-usd", "2"), "--per-run-usd"),
    maxTurns: Math.floor(positive(option("max-turns", "40"), "--max-turns")),
    outFile: option("out", join(here, "results", date, "runs.jsonl")),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  let options;
  try {
    options = parseOptions(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
  const probe = probeBuiltinSkills();
  console.log(`Claude Code brings ${probe.skills.length} skills of its own; they do not void a run (probe cost $${round(probe.costUsd)}).`);
  const summary = await runSet({ ...options, builtinSkills: probe.skills });
  console.log(`Done: ${summary.completed} runs, ${summary.skipped} skipped, about $${round(summary.spentUsd + probe.costUsd)}.`);
}
