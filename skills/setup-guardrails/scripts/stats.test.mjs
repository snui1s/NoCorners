import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { report, summarise } from "../assets/hooks/stats.mjs";

const event = (session, hook, outcome, rules) => ({ time: "2026-12-04T00:00:00Z", session, hook, outcome, rules });

const sample = [
  event("a", "fast", "blocked", ["S101"]),
  event("a", "fast", "blocked", ["S101", "B008"]),
  event("a", "fast", "blocked", ["S101"]),
  event("b", "stop", "blocked", ["TS2322"]),
  event("b", "stop", "released", ["TS2322"]),
  event("c", "fast", "blocked", ["S101"]),
];

test("summary_counts_blocks_sessions_and_the_worst_single_session_per_rule", () => {
  const rows = summarise(sample);
  assert.deepEqual(rows[0], { rule: "S101", blocks: 4, sessions: 2, worstSession: 3 });
  assert.deepEqual(rows.find((row) => row.rule === "TS2322"), { rule: "TS2322", blocks: 1, sessions: 1, worstSession: 1 });
});

test("report_lists_rules_most_blocked_first_and_counts_released_stops", () => {
  const root = mkdtempSync(join(tmpdir(), "stats-"));
  mkdirSync(join(root, ".claude/.guardrails-state"), { recursive: true });
  writeFileSync(join(root, ".claude/.guardrails-state/stats.jsonl"), `${sample.map((e) => JSON.stringify(e)).join("\n")}\nnot json\n`);
  const text = report(root);
  assert.match(text, /3 sessions/);
  assert.ok(text.indexOf("S101") < text.indexOf("B008"));
  assert.match(text, /S101 +4 +2 +3/);
  assert.match(text, /released.*1/i);
});

test("report_without_data_says_so", () => {
  assert.match(report(mkdtempSync(join(tmpdir(), "stats-"))), /no blocks recorded/i);
});
