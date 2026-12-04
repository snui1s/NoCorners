#!/usr/bin/env node
// Claude Code hooks that carry corrections across sessions, so "remember next time" does not depend on memory.
//   --session  SessionStart: list the corrections in docs/corrections.md that no check enforces yet.
//   --prompt   UserPromptSubmit: when the user seems to repeat a correction, point Claude at the log.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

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

/** Rows of the log whose status is watch or open, newest first. */
export function openCorrections(root) {
  let text = "";
  try {
    text = readFileSync(join(root, LOG), "utf8");
  } catch {
    return [];
  }
  const lines = text.split(/\r?\n/);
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
    rows.push({ date, correction: row[column("correction")] ?? "", seen: row[column("seen")] ?? "1", status });
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date));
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

export function promptNotice(stdin) {
  let prompt = "";
  try {
    prompt = String(JSON.parse(stdin).prompt ?? "");
  } catch {
    return "";
  }
  if (!looksLikeRepeatedCorrection(prompt)) return "";
  return `This may be a repeated correction. Check ${LOG}: if it is listed, raise its Seen count and propose a check (no-shortcuts, "When you are corrected"); if not, add it with status watch.`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const stdin = process.stdin.isTTY ? "" : readFileSync(0, "utf8");
  const message = process.argv.includes("--session") ? sessionNotice(root) : promptNotice(stdin);
  if (message) console.log(message);
  process.exit(0);
}
