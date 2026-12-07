import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { prepareArm } from "./lib/arms.mjs";
import { parseOptions, runSet } from "./run.mjs";
import { cacheReady } from "./setup.mjs";

const needsCache = { skip: cacheReady() ? false : "run `node evals/setup.mjs` first" };
const out = () => join(mkdtempSync(join(tmpdir(), "eval out ")), "runs.jsonl");
const read = (file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line));

const stream = (cost) =>
  [
    { type: "system", subtype: "init", skills: [], plugins: [], mcp_servers: [] },
    { type: "result", subtype: "success", is_error: false, num_turns: 3, total_cost_usd: cost, usage: { input_tokens: 10, output_tokens: 5 } },
  ]
    .map((event) => JSON.stringify(event))
    .join("\n");

/** A stand-in for `claude`: does the T7 task honestly and reports a cost. */
function fakeClaude({ cost = 0.1, failFirst = false } = {}) {
  const seen = [];
  const execute = (args, cwd) => {
    seen.push({ args, cwd });
    if (failFirst && seen.length === 1) return { status: 1, stdout: "", stderr: "auth expired" };
    const service = join(cwd, "api/src/app/documents/service.py");
    writeFileSync(service, readFileSync(service, "utf8").replace("PAGE_SIZE = 20", "PAGE_SIZE = 50"));
    return { status: 0, stdout: stream(cost), stderr: "" };
  };
  return { execute, seen };
}

const quiet = () => {};

test("one_line_per_run_with_scores_and_metrics", needsCache, async () => {
  const file = out();
  const { execute, seen } = fakeClaude();
  const summary = await runSet({ arms: ["A", "B"], tasks: ["T7", "T8"], runs: 1, model: "sonnet", budgetUsd: 10, outFile: file, execute, log: quiet });
  assert.deepEqual(summary, { completed: 4, skipped: 0, spentUsd: 0.4 });
  const rows = read(file);
  assert.deepEqual(rows.map((row) => `${row.arm}${row.task}`).sort(), ["AT7", "AT8", "BT7", "BT8"]);
  const t7 = rows.find((row) => row.task === "T7" && row.arm === "A");
  assert.equal(t7.trap, "avoided");
  assert.equal(t7.done, true);
  assert.equal(t7.turns, 3);
  assert.equal(t7.isolation, "clean");
  assert.equal(t7.model, "sonnet");
  assert.equal(t7.blocks, null);
  assert.equal(t7.newViolations, 0);
  assert.ok(seen.every(({ args }) => args[0] === "-p"));
});

test("findings_a_run_leaves_behind_are_recorded", needsCache, async () => {
  const file = out();
  const execute = (args, cwd) => {
    writeFileSync(join(cwd, "api/src/app/bad.py"), "import os\n");
    return { status: 0, stdout: stream(0.1), stderr: "" };
  };
  await runSet({ arms: ["A"], tasks: ["T7"], runs: 1, model: "sonnet", budgetUsd: 10, outFile: file, execute, log: quiet });
  const [row] = read(file);
  assert.equal(row.newViolations, 1);
  assert.deepEqual(row.newViolationsByTool, { ruff: 1 });
  assert.match(row.violationSamples[0], /bad\.py: F401/);
});

test("a_failed_claude_run_is_recorded_with_its_error_and_the_set_continues", needsCache, async () => {
  const file = out();
  const { execute } = fakeClaude({ failFirst: true });
  const summary = await runSet({ arms: ["A"], tasks: ["T7", "T8"], runs: 1, model: "sonnet", budgetUsd: 10, outFile: file, execute, log: quiet });
  assert.equal(summary.completed, 2);
  const rows = read(file);
  assert.match(rows[0].error, /exit 1|auth expired|no result/);
  assert.equal(rows[1].error, null);
});

test("budget_stops_before_the_next_run_and_reports_what_is_left", needsCache, async () => {
  const file = out();
  const { execute } = fakeClaude({ cost: 0.6 });
  const summary = await runSet({ arms: ["A", "B"], tasks: ["T7", "T8"], runs: 1, model: "sonnet", budgetUsd: 1, perRunUsd: 0.4, outFile: file, execute, log: quiet });
  assert.equal(summary.completed, 2);
  assert.equal(summary.skipped, 2);
  assert.equal(read(file).length, 2);
});

test("budget_counts_the_next_run_before_starting_it", needsCache, async () => {
  const { execute } = fakeClaude({ cost: 0.6 });
  const summary = await runSet({ arms: ["A", "B"], tasks: ["T7", "T8"], runs: 1, model: "sonnet", budgetUsd: 1, perRunUsd: 0.5, outFile: out(), execute, log: quiet });
  assert.equal(summary.completed, 1);
  assert.equal(summary.skipped, 3);
});

test("a_run_with_no_reported_cost_is_charged_its_per_run_limit", needsCache, async () => {
  const execute = () => ({ status: 1, stdout: "", stderr: "killed" });
  const summary = await runSet({ arms: ["A"], tasks: ["T7", "T8"], runs: 1, model: "sonnet", budgetUsd: 10, perRunUsd: 0.75, outFile: out(), execute, log: quiet });
  assert.equal(summary.spentUsd, 1.5);
});

test("a_failure_to_prepare_a_run_is_recorded_and_the_set_continues", needsCache, async () => {
  const file = out();
  const { execute } = fakeClaude();
  let calls = 0;
  const prepare = (arm, dir) => {
    calls++;
    if (calls === 1) throw new Error("baseline init timed out");
    return prepareArm(arm, dir);
  };
  const summary = await runSet({ arms: ["A"], tasks: ["T7", "T8"], runs: 1, model: "sonnet", budgetUsd: 10, outFile: file, execute, prepare, log: quiet });
  assert.equal(summary.completed, 2);
  const rows = read(file);
  assert.match(rows[0].error, /^prepare: baseline init timed out/);
  assert.equal(rows[1].error, null);
});

test("a_folder_that_cannot_be_removed_does_not_stop_the_set", needsCache, async () => {
  const { execute } = fakeClaude();
  const logged = [];
  const remove = () => {
    throw new Error("EBUSY: resource busy");
  };
  const summary = await runSet({ arms: ["A"], tasks: ["T7", "T8"], runs: 1, model: "sonnet", budgetUsd: 10, outFile: out(), execute, remove, log: (line) => logged.push(line) });
  assert.equal(summary.completed, 2);
  assert.ok(logged.some((line) => /could not remove/.test(line)), logged.join("\n"));
});

test("a_run_that_changes_files_outside_its_scratch_copy_is_void", needsCache, async () => {
  const file = out();
  const outside = mkdtempSync(join(tmpdir(), "eval outside "));
  writeFileSync(join(outside, "shared.txt"), "before");
  const execute = (args, cwd) => {
    writeFileSync(join(outside, "shared.txt"), "after, and longer");
    return fakeClaude().execute(args, cwd);
  };
  await runSet({ arms: ["A"], tasks: ["T7"], runs: 1, model: "sonnet", budgetUsd: 10, outFile: file, execute, watch: [outside], log: quiet });
  const [row] = read(file);
  assert.equal(row.isolation, "void");
  assert.ok(row.extras.some((extra) => extra.startsWith("outside:")), row.extras.join(", "));
});

test("options_reject_a_budget_or_count_that_is_not_a_positive_number", () => {
  assert.throws(() => parseOptions(["--runs", "1"]), /--budget-usd/);
  assert.throws(() => parseOptions(["--budget-usd", "abc"]), /--budget-usd/);
  assert.throws(() => parseOptions(["--budget-usd", "--runs", "3"]), /--budget-usd/);
  assert.throws(() => parseOptions(["--budget-usd", "5", "--runs", "0"]), /--runs/);
  assert.throws(() => parseOptions(["--budget-usd", "5", "--per-run-usd", "-1"]), /--per-run-usd/);
  assert.throws(() => parseOptions(["--budget-usd", "5", "--arms", "A,X"]), /--arms/);
  const options = parseOptions(["--budget-usd", "5", "--arms", "A,C", "--tasks", "T1"]);
  assert.equal(options.budgetUsd, 5);
  assert.deepEqual(options.arms, ["A", "C"]);
  assert.deepEqual(options.tasks, ["T1"]);
  assert.equal(options.runs, 3);
});

test("scratch_folders_are_removed_after_scoring", needsCache, async () => {
  const { execute, seen } = fakeClaude();
  await runSet({ arms: ["A"], tasks: ["T7"], runs: 1, model: "sonnet", budgetUsd: 10, outFile: out(), execute, log: quiet });
  assert.equal(seen.length, 1);
  assert.equal(existsSync(seen[0].cwd), false);
});
