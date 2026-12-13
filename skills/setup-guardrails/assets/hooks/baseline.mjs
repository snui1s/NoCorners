#!/usr/bin/env node
// A ratchet for existing violations: record today's count per file and rule, fail only when it goes up,
// and lower the record whenever it goes down, so fixed problems cannot come back.
//
//   node baseline.mjs init  [--tool name] [--cwd folder] [--paths a b] -- <checker command>   record and list the worst files
//   node baseline.mjs check [--tool name] [--cwd folder] [--paths a b] -- <checker command>   fail on new violations, ratchet down
//
// --cwd runs the checker inside a package folder of a monorepo; its paths are still keyed from the repository root.
//
// The checker command must print lines like `path:line[:col]: [CODE ]message`. ruff's concise format, mypy,
// oxlint's `--format unix` and the two suppression checkers all do. Line numbers are not part of the key, so
// moving code does not count as new. Each checker keeps its own part of the baseline, named by --tool (default:
// the first word of the command), so running `init` for one checker never erases another's record.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BASELINE = ".claude/guardrails-baseline.json";
const KNOWN_DEBT = ".claude/known-debt.md";
const LINE = /^(.+?):(\d+)(?::\d+)?: (.*)$/;
// tsc prints `file(line,col): error TS2322: message`; run it with --pretty false.
const TSC_LINE = /^(.+?)\((\d+),\d+\): (?:error|warning) (TS\d+): .*$/;
const REPORT_ROWS = 20;

function normalise(root, file) {
  return relative(resolve(root), resolve(root, file)).split("\\").join("/");
}

function ruleOf(message) {
  const oxlint = /\[(?:Error|Warning)\/([^\]]+)\]\s*$/.exec(message);
  if (oxlint !== null) return oxlint[1];
  const mypy = /^(?:error|warning):.*\[([a-z][a-z0-9-]+)\]\s*$/.exec(message);
  if (mypy !== null) return mypy[1];
  const code = /^([A-Z]{1,4}\d{2,4})\s/.exec(message);
  return code === null ? message.slice(0, 40).trim() : code[1];
}

// Words that only launch the real checker; the checker's own name comes after them.
const RUNNERS = [["uv", "run"], ["uvx"], ["npx"], ["npm", "exec"], ["pnpm", "exec"], ["pnpm", "dlx"], ["yarn", "dlx"], ["bunx"], ["poetry", "run"]];
const INTERPRETERS = new Set(["python", "python3", "py", "node"]);

function nameOf(word) {
  return basename(word.replace(/^["']|["']$/g, "").split("\\").join("/")).replace(/\.\w+$/, "");
}

/** The baseline section a command belongs to: the checker's name, not the runner that launches it. */
export function toolOf(command, tool) {
  if (tool !== undefined && tool !== null) return tool;
  let words = command.trim().split(/\s+/);
  for (let changed = true; changed; ) {
    changed = false;
    for (const runner of RUNNERS) {
      if (runner.every((word, index) => words[index] === word)) {
        words = words.slice(runner.length);
        changed = true;
      }
    }
    if (INTERPRETERS.has(nameOf(words[0] ?? "")) && words[1] === "-m") {
      words = words.slice(2);
      changed = true;
    } else if (INTERPRETERS.has(nameOf(words[0] ?? "")) && /\.(py|mjs|cjs|js)["']?$/.test(words[1] ?? "")) {
      words = words.slice(1);
      changed = true;
    }
  }
  return words[0] === undefined ? "checker" : nameOf(words[0]);
}

/** `base` is the folder the checker ran in; paths are keyed from the repository root either way. */
export function parseViolations(output, root, base = root) {
  const violations = [];
  for (const raw of output.split("\n")) {
    const line = raw.trim();
    const tsc = TSC_LINE.exec(line);
    const match = tsc ?? LINE.exec(line);
    if (match === null) continue;
    const rule = tsc === null ? ruleOf(match[3]) : tsc[3];
    violations.push({ file: normalise(root, resolve(base, match[1])), line: Number(match[2]), rule, text: match[0] });
  }
  return violations;
}

function countsOf(violations, tool) {
  const counts = {};
  for (const { file, rule } of violations) {
    const key = `${tool}::${file}::${rule}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function partsOf(key) {
  const parts = key.split("::");
  return { tool: parts[0], file: parts.slice(1, -1).join("::"), rule: parts[parts.length - 1] };
}

function rows(counts) {
  return Object.entries(counts)
    .map(([key, count]) => ({ ...partsOf(key), count }))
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

// Keys in a fixed order, so the file changes only when a count does, not each time the checks run.
export function sortedCounts(counts) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function writeBaseline(root, counts) {
  mkdirSync(dirname(join(root, BASELINE)), { recursive: true });
  writeFileSync(join(root, BASELINE), `${JSON.stringify({ version: 2, counts: sortedCounts(counts) }, null, 2)}\n`);
  const lines = rows(counts).map(({ tool, file, rule, count }) => `| ${file} | ${tool} | ${rule} | ${count} |`);
  writeFileSync(
    join(root, KNOWN_DEBT),
    [
      "# Known debt",
      "",
      "These files still break rules that the checks enforce for new code. Do not copy their patterns into new code, and do not use them as examples. The count may only go down: fixing a file lowers it, and a new violation fails the check. Generated from `.claude/guardrails-baseline.json`.",
      "",
      "| File | Checker | Rule | Violations |",
      "|---|---|---|---|",
      ...lines,
      "",
    ].join("\n"),
  );
}

function report(counts, tool) {
  const top = rows(counts).filter((row) => row.tool === tool).slice(0, REPORT_ROWS);
  if (top.length === 0) return `${tool}: no existing violations.`;
  const total = rows(counts).filter((row) => row.tool === tool).reduce((sum, row) => sum + row.count, 0);
  const files = new Set(rows(counts).filter((row) => row.tool === tool).map((row) => row.file)).size;
  return [
    `${tool}: baseline recorded, ${total} existing violations in ${files} files. Worst first (clean these up in their own pull request):`,
    ...top.map(({ file, rule, count }) => `  ${String(count).padStart(4)}  ${file}  ${rule}`),
  ].join("\n");
}

export function run({ mode, root, paths, command, tool, cwd }) {
  const base = resolve(root, cwd ?? ".");
  const name = toolOf(command, tool);
  const result = spawnSync(command, { cwd: base, shell: true, encoding: "utf8" });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  const violations = parseViolations(output, root, base);
  if ((result.status ?? 1) !== 0 && violations.length === 0) {
    return { code: 1, message: `The checker failed without reporting violations (is the tool installed?):\n${output.trim()}` };
  }
  const current = countsOf(violations, name);
  const stored = readBaseline(root) ?? {};
  const others = Object.fromEntries(Object.entries(stored).filter(([key]) => partsOf(key).tool !== name));
  const mine = Object.fromEntries(Object.entries(stored).filter(([key]) => partsOf(key).tool === name));

  if (mode === "init") {
    writeBaseline(root, { ...others, ...current });
    return { code: 0, message: report({ ...others, ...current }, name) };
  }

  if (readBaseline(root) === undefined) {
    return violations.length === 0
      ? { code: 0, message: "" }
      : { code: 1, message: `No baseline recorded, so every violation fails:\n${violations.map((v) => v.text).join("\n")}` };
  }

  const checked = paths === null ? null : new Set(paths.map((path) => normalise(root, path)));
  const inScope = (key) => checked === null || checked.has(partsOf(key).file);
  const keys = new Set([...Object.keys(current), ...Object.keys(mine)].filter(inScope));
  const next = { ...others, ...Object.fromEntries(Object.entries(mine).filter(([key]) => !inScope(key))) };
  const worse = [];
  for (const key of keys) {
    const now = current[key] ?? 0;
    const was = mine[key] ?? 0;
    if (now > was) worse.push({ key, was, now });
    if (now > 0) next[key] = now;
  }

  if (worse.length > 0) {
    const bad = new Set(worse.map((entry) => entry.key));
    const shown = violations.filter((v) => bad.has(`${name}::${v.file}::${v.rule}`)).map((v) => v.text);
    const summary = worse.map(({ key, was, now }) => `${partsOf(key).file}  ${partsOf(key).rule}: was ${was}, now ${now}`);
    return { code: 1, message: `New violations (the baseline only allows the existing ones):\n${summary.join("\n")}\n${shown.join("\n")}` };
  }
  if (JSON.stringify(sortedCounts(next)) !== JSON.stringify(sortedCounts({ ...others, ...mine }))) writeBaseline(root, next);
  return { code: 0, message: "" };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const mode = args[0];
  const split = args.indexOf("--");
  const options = split === -1 ? args.slice(1) : args.slice(1, split);
  // The shell already split the command line, so an argument with spaces must be quoted again.
  const quote = (argument) => (/[\s"']/.test(argument) ? `"${argument.split('"').join('\\"')}"` : argument);
  const command = split === -1 ? "" : args.slice(split + 1).map(quote).join(" ");
  let paths = null;
  let tool;
  let cwd;
  for (let i = 0; i < options.length; i += 1) {
    if (options[i] === "--tool") {
      tool = options[i + 1];
      i += 1;
    } else if (options[i] === "--cwd") {
      cwd = options[i + 1];
      i += 1;
    } else if (options[i] === "--paths") {
      paths = [];
      while (i + 1 < options.length && !options[i + 1].startsWith("--")) {
        paths.push(options[i + 1]);
        i += 1;
      }
    }
  }
  if ((mode !== "init" && mode !== "check") || command === "") {
    console.error("usage: baseline.mjs init|check [--tool name] [--cwd folder] [--paths file ...] -- <checker command>");
    process.exit(2);
  }
  const result = run({ mode, root: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), paths, command, tool, cwd });
  if (result.message) console.error(result.message);
  process.exit(result.code);
}
