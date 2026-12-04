#!/usr/bin/env node
// Summarise the blocks recorded by run-checks.mjs: which rules Claude hits most, and whether it loops on one.
// Usage: node .claude/hooks/guardrails/stats.mjs
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const LOG = ".claude/.guardrails-state/stats.jsonl";

function events(root) {
  let text = "";
  try {
    text = readFileSync(join(root, LOG), "utf8");
  } catch {
    return [];
  }
  return text.split(/\r?\n/).flatMap((line) => {
    try {
      const event = JSON.parse(line);
      return Array.isArray(event.rules) ? [event] : [];
    } catch {
      return [];
    }
  });
}

/** Per rule: blocks, sessions it blocked in, and the most blocks in one session (a sign of looping). */
export function summarise(list) {
  const byRule = new Map();
  for (const event of list.filter((e) => e.outcome === "blocked")) {
    for (const rule of event.rules) {
      const perSession = byRule.get(rule) ?? new Map();
      perSession.set(event.session, (perSession.get(event.session) ?? 0) + 1);
      byRule.set(rule, perSession);
    }
  }
  return [...byRule.entries()]
    .map(([rule, perSession]) => {
      const counts = [...perSession.values()];
      return { rule, blocks: counts.reduce((sum, n) => sum + n, 0), sessions: counts.length, worstSession: Math.max(...counts) };
    })
    .sort((a, b) => b.blocks - a.blocks || a.rule.localeCompare(b.rule));
}

export function report(root) {
  const list = events(root);
  if (list.length === 0) return "No blocks recorded yet.";
  const rows = summarise(list);
  const sessions = new Set(list.map((e) => e.session)).size;
  const released = list.filter((e) => e.outcome === "released").length;
  const width = Math.max(4, ...rows.map((row) => row.rule.length));
  const lines = [
    `${list.length} events across ${sessions} sessions. Stop hook released after its block limit: ${released}.`,
    "",
    `${"rule".padEnd(width)}  blocks  sessions  worst session`,
    ...rows.map((row) => `${row.rule.padEnd(width)}  ${String(row.blocks).padStart(6)}  ${String(row.sessions).padStart(8)}  ${String(row.worstSession).padStart(13)}`),
    "",
    "A rule with a high worst-session count is one Claude keeps hitting in a loop: its message or the skill that explains it is not clear enough.",
  ];
  return lines.join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  console.log(report(process.env.CLAUDE_PROJECT_DIR ?? process.cwd()));
}
