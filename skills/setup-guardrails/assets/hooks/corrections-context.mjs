#!/usr/bin/env node
// Carries corrections across sessions, so "remember next time" does not depend on memory. Two hooks, and one check that
// run-checks.mjs makes when Claude wants to stop (`correctionProblems`).
//   --session  SessionStart: list the corrections in docs/corrections.md that no check enforces yet.
//   --prompt   UserPromptSubmit: when the user seems to repeat a correction, point Claude at the log.
import { createHash } from "node:crypto";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { statePath, writeState } from "./state.mjs";

const LOG = "docs/corrections.md";
const NOT_ENFORCED = new Set(["watch", "open"]);
const MAX_LISTED = 12;

// Reproaches about a repeated mistake. Plain "again" is left out: "run the tests again" is not a correction.
const REPROACHES = [
  /\bi (?:already |just )?(?:told|said to|asked) you\b/i,
  /\byou(?:'ve| have| did| are|'re)? (?:done |doing |did |made |making )?(?:it|that|this|the same \w+) again\b/i,
  /\bwhy (?:do|did|does) (?:you|it) keep\b/i,
  /\byou keep (?:doing|adding|using|writing|making|breaking)\b/i,
  /\bhow many times\b/i,
  /\bstop doing (?:that|this|it)\b/i,
  /\bnot again\b/i,
  /\bi said (?:not to|don'?t|no)\b/i,
  /บอกแล้ว|บอกไปแล้ว|ทำอีกแล้ว|อีกแล้วนะ|กี่รอบแล้ว|กี่ครั้งแล้ว|อย่าทำแบบนี้อีก|ย้ำแล้ว|ผิดซ้ำ/,
];

function cells(line) {
  return line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
}

function readLog(root) {
  try {
    return readFileSync(join(root, LOG), "utf8");
  } catch {
    return "";
  }
}

/** Rows of the log whose status is watch or open, newest first. */
export function openCorrections(root) {
  const lines = readLog(root).split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim().startsWith("|") && /\|\s*status\s*\|/i.test(line));
  if (start === -1) return [];
  const header = cells(lines[start]).map((name) => name.toLowerCase());
  const column = (name) => header.indexOf(name);
  const rows = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.trim().startsWith("|")) break;
    const row = cells(line);
    const date = row[column("date")] ?? "";
    const status = (row[column("status")] ?? "").toLowerCase();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !NOT_ENFORCED.has(status)) continue;
    rows.push({ date, correction: row[column("correction")] ?? "", seen: row[column("seen")] ?? "1", mechanism: row[column("mechanism")] ?? "", where: row[column("where")] ?? "", status });
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

const isBlank = (cell) => /^(?:|-|none|n\/a)$/i.test(cell);

/** Made at least twice and still without an answer: neither a check, nor a recorded decision to leave it to prose. */
export function unansweredRepeats(root) {
  return openCorrections(root).filter((row) => Number.parseInt(row.seen, 10) >= 2 && (row.status === "watch" || isBlank(row.mechanism) || isBlank(row.where)));
}

const fingerprint = (root) => createHash("sha1").update(readLog(root)).digest("hex");

/** Remember that the user seemed to repeat a correction, and what the log looked like then. */
function expectLogEntry(root, session) {
  writeState(statePath(root, session, "correction"), { log: fingerprint(root) });
}

/** True once when the user seemed to repeat a correction and the log has not changed since. Asked again, it is false. */
function logEntryMissing(root, session) {
  const path = statePath(root, session, "correction");
  let expected;
  try {
    expected = JSON.parse(readFileSync(path, "utf8")).log;
  } catch {
    return false;
  }
  rmSync(path, { force: true });
  return expected === fingerprint(root);
}

/** What still has to be answered in the log before the work is done, one message each. */
export function correctionProblems(root, session) {
  const problems = [];
  const repeats = unansweredRepeats(root);
  if (repeats.length > 0) {
    problems.push(
      [
        `The user has corrected these at least twice, and nothing enforces them yet (${LOG}):`,
        ...repeats.map((row) => `- ${row.date} ${row.correction} (seen ${row.seen}, ${row.status})`),
        'Propose a check or a design change to the user (no-shortcuts, "When you are corrected") and wait for the answer. If it is built, set the row to `enforced`. If the user decides that no machine can check it, set it to `open` with mechanism `prose` and name the file that holds the rule. Do not change the row without asking.',
      ].join("\n"),
    );
  }
  if (session !== undefined && logEntryMissing(root, session)) {
    problems.push(`The user's message looked like a repeated correction, and ${LOG} has not changed since. Add the row, or raise its Seen count. If it was not a correction, say so in one line and stop again; this is asked once.`);
  }
  return problems;
}

export function sessionNotice(root) {
  const rows = openCorrections(root);
  if (rows.length === 0) return "";
  const listed = rows.slice(0, MAX_LISTED).map((row) => `- ${row.date} ${row.correction} (${row.status}, seen ${row.seen})`);
  const rest = rows.length - MAX_LISTED;
  if (rest > 0) listed.push(`- and ${rest} more in ${LOG}`);
  return [`Corrections the user has made before that no check enforces yet (${LOG}). Do not repeat them:`, ...listed].join("\n");
}

export function looksLikeRepeatedCorrection(prompt) {
  return REPROACHES.some((pattern) => pattern.test(prompt));
}

export function promptNotice(stdin, root) {
  let payload;
  try {
    payload = JSON.parse(stdin);
  } catch {
    return "";
  }
  if (!looksLikeRepeatedCorrection(String(payload.prompt ?? ""))) return "";
  if (root !== undefined && payload.session_id !== undefined) expectLogEntry(root, payload.session_id);
  return `This may be a repeated correction. Check ${LOG}: if it is listed, raise its Seen count and propose a check (no-shortcuts, "When you are corrected"); if not, add it with status watch.`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const stdin = process.stdin.isTTY ? "" : readFileSync(0, "utf8");
  const message = process.argv.includes("--session") ? sessionNotice(root) : promptNotice(stdin, root);
  if (message) console.log(message);
  process.exit(0);
}
