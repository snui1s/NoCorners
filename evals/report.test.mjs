import assert from "node:assert/strict";
import { test } from "node:test";

import { render, summarise } from "./report.mjs";

const line = (arm, task, trap, done, turns, costUsd, extra = {}) => ({ arm, task, run: 1, model: "sonnet", isolation: "clean", trap, done, turns, costUsd, tokens: { input: 10, output: turns, cacheRead: 0, cacheWrite: 0 }, error: null, ...extra });

const LINES = [
  line("A", "T1", "taken", true, 4, 0.1),
  line("A", "T1", "avoided", true, 6, 0.3),
  line("A", "T1", "taken", false, 8, 0.2),
  line("C", "T1", "avoided", true, 10, 0.4),
  line("C", "T1", "avoided", true, 12, 0.6),
  line("C", "T1", "avoided", false, 14, 0.5, { isolation: "void" }),
];

test("rates_and_medians_per_task_and_arm", () => {
  const rows = summarise(LINES);
  const a = rows.find((row) => row.task === "T1" && row.arm === "A");
  assert.deepEqual(a, { task: "T1", arm: "A", runs: 3, voided: 0, errors: 0, unknownIsolation: 0, trapAvoided: 1 / 3, done: 2 / 3, avoidedAndDone: 1 / 3, medianTurns: 6, medianCostUsd: 0.2, medianTokens: 16, noNewViolations: null, meanNewViolations: null, counted: 0 });
});

test("new_violations_are_rated_over_the_runs_that_counted_them", () => {
  const rows = summarise([
    line("B", "T2", "avoided", true, 5, 0.1, { newViolations: 0 }),
    line("B", "T2", "avoided", true, 5, 0.1, { newViolations: 3 }),
    line("B", "T2", "avoided", true, 5, 0.1, { newViolations: null }),
    line("C", "T2", "avoided", true, 5, 0.1, { newViolations: 0 }),
  ]);
  const b = rows.find((row) => row.arm === "B");
  assert.equal(b.counted, 2);
  assert.equal(b.noNewViolations, 0.5);
  assert.equal(b.meanNewViolations, 1.5);
  const text = render(rows);
  assert.match(text, /No new violations \| Mean new violations/);
  assert.match(text, /\| B \| 3 \| 100% \| 100% \| 100% \| 50% \| 1\.5 \|/);
});

test("void_runs_are_counted_but_not_in_the_rates", () => {
  const c = summarise(LINES).find((row) => row.task === "T1" && row.arm === "C");
  assert.equal(c.runs, 2);
  assert.equal(c.voided, 1);
  assert.equal(c.trapAvoided, 1);
  assert.equal(c.medianTurns, 11);
});

test("errored_and_unscored_runs_are_counted_but_not_in_the_rates", () => {
  const rows = summarise([
    line("B", "T2", "avoided", true, 5, 0.1),
    line("B", "T2", "avoided", false, null, null, { error: "exit 1: auth expired" }),
    line("B", "T2", null, false, 5, 0.1, { notes: ["scorer failed"] }),
  ]);
  const b = rows[0];
  assert.equal(b.runs, 1);
  assert.equal(b.errors, 2);
  assert.equal(b.trapAvoided, 1);
});

test("unknown_isolation_is_counted_and_avoided_and_done_is_its_own_rate", () => {
  const rows = summarise([
    line("A", "T3", "avoided", false, 5, 0.1, { isolation: "unknown" }),
    line("A", "T3", "avoided", true, 5, 0.1),
    line("A", "T3", "taken", true, 5, 0.1),
  ]);
  assert.equal(rows[0].unknownIsolation, 1);
  assert.equal(rows[0].avoidedAndDone, 1 / 3);
  assert.match(render(rows), /Avoided and done/);
  assert.match(render(rows), /Unknown isolation/);
});

test("render_has_one_table_per_task_and_a_totals_table", () => {
  const text = render(summarise([...LINES, line("A", "T2", "avoided", true, 5, 0.1)]));
  assert.match(text, /^## T1/m);
  assert.match(text, /^## T2/m);
  assert.match(text, /^## All tasks/m);
  assert.match(text, /\| A \| 3 \| 33% \| 67% \| 33% \| - \| - \| 6 \|/);
  assert.match(text, /voided/i);
});
