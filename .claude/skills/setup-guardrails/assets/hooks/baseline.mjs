#!/usr/bin/env node
// A ratchet for existing violations: record today's count per file and rule, fail only when it goes up,
// and lower the record whenever it goes down, so fixed problems cannot come back.
//
//   node baseline.mjs init  [--paths a b] -- <checker command>   record the baseline and list the worst files
//   node baseline.mjs check [--paths a b] -- <checker command>   fail on new violations, ratchet down on fixes
//
// The checker command must print lines like `path:line[:col]: [CODE ]message` (ruff's concise format and the
// suppression checkers do). Line numbers are not part of the key, so moving code does not count as new.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BASELINE = ".claude/guardrails-baseline.json";
const KNOWN_DEBT = ".claude/known-debt.md";
const LINE = /^(.+?):(\d+)(?::\d+)?: (.*)$/;
const REPORT_ROWS = 20;

function normalise(root, file) {
  return relative(resolve(root), resolve(root, file)).split("\\").join("/");
}

function ruleOf(message) {
  const code = /^([A-Z]{1,4}\d{2,4})\s/.exec(message);
  return code === null ? message.slice(0, 40).trim() : code[1];
}

export function parseViolations(output, root) {
  return output
    .split("\n")
    .map((line) => LINE.exec(line.trim()))
    .filter((match) => match !== null)
    .map((match) => ({ file: normalise(root, match[1]), line: Number(match[2]), rule: ruleOf(match[3]), text: match[0] }));
}

function countsOf(violations) {
  const counts = {};
  for (const { file, rule } of violations) {
    const key = `${file}::${rule}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function rows(counts) {
  return Object.entries(counts)
    .map(([key, count]) => ({ file: key.split("::")[0], rule: key.split("::")[1], count }))
    .sort((a, b) => b.count - a.count || a.file.localeCompare(b.file));
}

function readBaseline(root) {
  const path = join(root, BASELINE);
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, "utf8")).counts ?? {};
  } catch {
    return undefined;
  }
}

function writeBaseline(root, counts) {
  mkdirSync(dirname(join(root, BASELINE)), { recursive: true });
  writeFileSync(join(root, BASELINE), `${JSON.stringify({ version: 1, counts }, null, 2)}\n`);
  const lines = rows(counts).map(({ file, rule, count }) => `| ${file} | ${rule} | ${count} |`);
  writeFileSync(
    join(root, KNOWN_DEBT),
    [
      "# Known debt",
      "",
      "These files still break rules that the checks enforce for new code. Do not copy their patterns into new code, and do not use them as examples. The count may only go down: fixing a file lowers it, and a new violation fails the check. Generated from `.claude/guardrails-baseline.json`.",
      "",
      "| File | Rule | Violations |",
      "|---|---|---|",
      ...lines,
      "",
    ].join("\n"),
  );
}

function report(counts) {
  const top = rows(counts).slice(0, REPORT_ROWS);
  if (top.length === 0) return "No existing violations.";
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return [
    `Baseline recorded: ${total} existing violations in ${new Set(rows(counts).map((row) => row.file)).size} files. Worst first (clean these up in their own pull request):`,
    ...top.map(({ file, rule, count }) => `  ${String(count).padStart(4)}  ${file}  ${rule}`),
  ].join("\n");
}

export function run({ mode, root, paths, command }) {
  const result = spawnSync(command, { cwd: root, shell: true, encoding: "utf8" });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  const violations = parseViolations(output, root);
  if ((result.status ?? 1) !== 0 && violations.length === 0) {
    return { code: 1, message: `The checker failed without reporting violations (is the tool installed?):\n${output.trim()}` };
  }
  const current = countsOf(violations);

  if (mode === "init") {
    writeBaseline(root, current);
    return { code: 0, message: report(current) };
  }

  const baseline = readBaseline(root);
  if (baseline === undefined) {
    return violations.length === 0
      ? { code: 0, message: "" }
      : { code: 1, message: `No baseline recorded, so every violation fails:\n${violations.map((v) => v.text).join("\n")}` };
  }

  const checked = paths === null ? null : new Set(paths.map((path) => normalise(root, path)));
  const inScope = (key) => checked === null || checked.has(key.split("::")[0]);
  const keys = new Set([...Object.keys(current), ...Object.keys(baseline)].filter(inScope));
  const next = Object.fromEntries(Object.entries(baseline).filter(([key]) => !inScope(key)));
  const worse = [];
  for (const key of keys) {
    const now = current[key] ?? 0;
    const was = baseline[key] ?? 0;
    if (now > was) worse.push({ key, was, now });
    if (now > 0) next[key] = now;
  }

  if (worse.length > 0) {
    const bad = new Set(worse.map((entry) => entry.key));
    const shown = violations.filter((v) => bad.has(`${v.file}::${v.rule}`)).map((v) => v.text);
    const summary = worse.map(({ key, was, now }) => `${key.split("::").join("  ")}: was ${was}, now ${now}`);
    return { code: 1, message: `New violations (the baseline only allows the existing ones):\n${summary.join("\n")}\n${shown.join("\n")}` };
  }
  if (JSON.stringify(next) !== JSON.stringify(baseline)) writeBaseline(root, next);
  return { code: 0, message: "" };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const mode = args[0];
  const split = args.indexOf("--");
  const options = split === -1 ? args.slice(1) : args.slice(1, split);
  const command = split === -1 ? "" : args.slice(split + 1).join(" ");
  const flag = options.indexOf("--paths");
  const paths = flag === -1 ? null : options.slice(flag + 1);
  if ((mode !== "init" && mode !== "check") || command === "") {
    console.error("usage: baseline.mjs init|check [--paths file ...] -- <checker command>");
    process.exit(2);
  }
  const result = run({ mode, root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), paths, command });
  if (result.message) console.error(result.message);
  process.exit(result.code);
}
