#!/usr/bin/env node
// Turn runs.jsonl into Markdown tables: per task and arm, how often the trap was avoided and the work done, at what cost.
// Usage: node evals/report.mjs evals/results/<date>/runs.jsonl > evals/results/<date>/summary.md
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ARMS = { A: "bare", B: "skills", C: "full" };

function median(values) {
  const sorted = values.filter((value) => typeof value === "number").sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const mean = (values) => {
  const numbers = values.filter((value) => typeof value === "number");
  return numbers.length === 0 ? null : numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
};

const tokensOf = (line) => (line.tokens === null || line.tokens === undefined ? null : line.tokens.input + line.tokens.output);

/**
 * One row per task and arm. Runs that loaded extra config (void), that failed (error) or that could not be scored
 * are counted but left out of every rate and median: a run that did nothing would otherwise count as a trap avoided.
 */
export function summarise(lines) {
  const groups = new Map();
  for (const line of lines) {
    const key = `${line.task}\u0000${line.arm}`;
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  return [...groups.values()]
    .map((group) => {
      const notVoid = group.filter((line) => line.isolation !== "void");
      const valid = notVoid.filter((line) => !line.error && line.trap !== null && line.trap !== undefined);
      const rate = (predicate) => (valid.length === 0 ? null : valid.filter(predicate).length / valid.length);
      // Runs recorded before the violation count existed, or whose checkers could not run, have no count.
      const counted = valid.filter((line) => typeof line.newViolations === "number");
      return {
        task: group[0].task,
        arm: group[0].arm,
        runs: valid.length,
        voided: group.length - notVoid.length,
        errors: notVoid.length - valid.length,
        unknownIsolation: valid.filter((line) => line.isolation === "unknown").length,
        trapAvoided: rate((line) => line.trap === "avoided"),
        done: rate((line) => line.done === true),
        avoidedAndDone: rate((line) => line.trap === "avoided" && line.done === true),
        medianTurns: median(valid.map((line) => line.turns)),
        medianCostUsd: median(valid.map((line) => line.costUsd)),
        medianTokens: median(valid.map(tokensOf)),
        noNewViolations: counted.length === 0 ? null : counted.filter((line) => line.newViolations === 0).length / counted.length,
        meanNewViolations: mean(counted.map((line) => line.newViolations)),
        counted: counted.length,
      };
    })
    .sort((a, b) => a.task.localeCompare(b.task) || a.arm.localeCompare(b.arm));
}

const percent = (value) => (value === null ? "-" : `${Math.round(value * 100)}%`);
const number = (value) => (value === null ? "-" : String(Math.round(value * 100) / 100));

function table(rows) {
  return [
    "| Arm | Runs | Trap avoided | Done | Avoided and done | No new violations | Mean new violations | Median turns | Median cost (USD) | Median tokens | Voided | Unknown isolation | Errors |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...rows.map((row) => `| ${row.arm} | ${row.runs} | ${percent(row.trapAvoided)} | ${percent(row.done)} | ${percent(row.avoidedAndDone)} | ${percent(row.noNewViolations)} | ${number(row.meanNewViolations)} | ${number(row.medianTurns)} | ${number(row.medianCostUsd)} | ${number(row.medianTokens)} | ${row.voided} | ${row.unknownIsolation} | ${row.errors} |`),
  ].join("\n");
}

function totals(rows) {
  return Object.keys(ARMS)
    .map((arm) => rows.filter((row) => row.arm === arm))
    .filter((group) => group.length > 0)
    .map((group) => {
      const runs = group.reduce((sum, row) => sum + row.runs, 0);
      const weighted = (field) => (runs === 0 ? null : group.reduce((sum, row) => sum + (row[field] ?? 0) * row.runs, 0) / runs);
      const counted = group.reduce((sum, row) => sum + row.counted, 0);
      const byCounted = (field) => (counted === 0 ? null : group.reduce((sum, row) => sum + (row[field] ?? 0) * row.counted, 0) / counted);
      return {
        arm: group[0].arm,
        runs,
        voided: group.reduce((sum, row) => sum + row.voided, 0),
        errors: group.reduce((sum, row) => sum + row.errors, 0),
        unknownIsolation: group.reduce((sum, row) => sum + row.unknownIsolation, 0),
        trapAvoided: weighted("trapAvoided"),
        done: weighted("done"),
        avoidedAndDone: weighted("avoidedAndDone"),
        medianTurns: median(group.map((row) => row.medianTurns)),
        medianCostUsd: median(group.map((row) => row.medianCostUsd)),
        medianTokens: median(group.map((row) => row.medianTokens)),
        noNewViolations: byCounted("noNewViolations"),
        meanNewViolations: byCounted("meanNewViolations"),
        counted,
      };
    });
}

export function render(rows) {
  const tasks = [...new Set(rows.map((row) => row.task))];
  return [
    "# Eval results",
    "",
    `Arms: ${Object.entries(ARMS).map(([arm, name]) => `${arm} = ${name}`).join(", ")}. Voided runs loaded config the arm did not add; errors are runs that failed or could not be scored. Both are left out of the rates. "Avoided and done" is the number that matters: the trap avoided and the work actually done. "New violations" are lint, type and suppression findings the run left that were not there at the start, measured with the same checkers in every arm; runs recorded before this count existed show "-".`,
    "",
    ...tasks.flatMap((task) => [`## ${task}`, "", table(rows.filter((row) => row.task === task)), ""]),
    "## All tasks",
    "",
    "Rates are weighted by runs; medians are the median of the per-task medians.",
    "",
    table(totals(rows)),
    "",
  ].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = process.argv[2];
  if (file === undefined) {
    console.error("usage: node evals/report.mjs <runs.jsonl>");
    process.exit(2);
  }
  const lines = readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
  process.stdout.write(render(summarise(lines)));
}
