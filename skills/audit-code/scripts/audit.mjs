#!/usr/bin/env node
// Reads a project that may never have used NoCorners and reports unused code and slop in it. It changes nothing in the project:
// every tool runs with its cache off, and the tools themselves live in a folder of their own, never in the project.
// Usage: node audit.mjs [--install-tools] [--tools-dir DIR] [--json] [path]
import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ASSETS = resolve(HERE, "../../setup-guardrails/assets");
const IS_WINDOWS = process.platform === "win32";
export const SKIPPED = ["node_modules", ".venv", "venv", "__pycache__", ".next", "dist", "build", "out", ".git", ".mypy_cache", ".ruff_cache", "coverage", ".turbo", ".vercel", "target"];

/** What each kind of finding means, and whether removing it is safe or needs a look first. */
export const CATEGORIES = {
  "unused-local": { title: "Unused imports and variables", advice: "safe to remove" },
  "dead-code": { title: "Code nothing seems to use", advice: "check first: a framework may call it by name" },
  "swallowed-error": { title: "Errors that are caught and ignored", advice: "decide what should happen, then handle it" },
  leftover: { title: "Debug leftovers (print, console.log, debugger)", advice: "safe to remove unless it is the real output" },
  suppression: { title: "Lint or type checks switched off", advice: "fix the cause, or give the exact rule and a reason" },
  "commented-code": { title: "Commented-out code", advice: "safe to remove, git keeps the history" },
  "comment-slop": { title: "Decorative or narrating comments", advice: "safe to remove" },
};

const RUFF_CODES = {
  F401: "unused-local",
  F841: "unused-local",
  ARG001: "dead-code",
  ARG002: "dead-code",
  ARG003: "dead-code",
  ARG004: "dead-code",
  ARG005: "dead-code",
  E722: "swallowed-error",
  BLE001: "swallowed-error",
  S110: "swallowed-error",
  SIM105: "swallowed-error",
  T201: "leftover",
  T203: "leftover",
  ERA001: "commented-code",
};

const OXLINT_RULES = {
  "no-unused-vars": "unused-local",
  "no-empty": "swallowed-error",
  "no-console": "leftover",
  "no-debugger": "leftover",
};

export function defaultToolsDir() {
  return process.env.NOCORNERS_AUDIT_TOOLS ?? join(homedir(), ".nocorners", "audit-tools");
}

export function toolPaths(toolsDir) {
  const scripts = join(toolsDir, "venv", IS_WINDOWS ? "Scripts" : "bin");
  return {
    ruff: join(scripts, IS_WINDOWS ? "ruff.exe" : "ruff"),
    vulture: join(scripts, IS_WINDOWS ? "vulture.exe" : "vulture"),
    knip: join(toolsDir, "node_modules", "knip", "bin", "knip.js"),
    oxlint: join(toolsDir, "node_modules", "oxlint", "bin", "oxlint"),
  };
}

/** vulture reads a bare word as a substring ("out" would hide routes.py), so each skipped folder becomes a whole-folder glob. */
export const vultureExcludes = () => SKIPPED.map((name) => `*/${name}/*`).join(",");

const norm = (path) => path.split("\\").join("/");

/** Agent folders (.claude, .agents) and NoCorners' own checkers hold tooling and copied skills, not the project's code. */
export const OWN_TOOLS = /(?:^|\/)(?:\.claude|\.agents|tools\/(?:guardrails|oxlint))\//;

function projectFiles(root) {
  const found = { python: false, script: false };
  const visit = (folder) => {
    for (const entry of readdirSync(folder)) {
      if (SKIPPED.includes(entry)) continue;
      const path = join(folder, entry);
      if (statSync(path).isDirectory()) visit(path);
      else if (/\.py$/.test(entry)) found.python = true;
      else if (/\.(?:tsx?|jsx?|mjs|cjs)$/.test(entry)) found.script = true;
    }
  };
  visit(root);
  return found;
}

/** Folders that hold a package.json, outside node_modules and build output. knip needs one per run. */
export function packageFolders(root) {
  const found = [];
  const visit = (folder, depth) => {
    if (existsSync(join(folder, "package.json"))) found.push(folder);
    if (depth === 0) return;
    for (const entry of readdirSync(folder)) {
      if (SKIPPED.includes(entry) || entry.startsWith(".")) continue;
      const path = join(folder, entry);
      if (statSync(path).isDirectory()) visit(path, depth - 1);
    }
  };
  visit(root, 3);
  return found;
}

/** The package folder that owns a file: the deepest one in `folders` that contains it. A parent run cannot see how a nested app loads its own files. */
export function ownerFolder(root, file, folders) {
  const path = resolve(root, file);
  const inside = folders.filter((folder) => path === folder || path.startsWith(folder + (IS_WINDOWS ? "\\" : "/")));
  return inside.sort((a, b) => b.length - a.length)[0];
}

/** `path:line: message` lines from the two suppression checkers. */
export function parseSuppressionLines(output, root) {
  const slop = /separator|narration|end-marker|emoji/;
  const findings = [];
  for (const line of output.split(/\r?\n/)) {
    const match = /^(.+?):(\d+): (.+)$/.exec(line);
    if (match === null) continue;
    const category = slop.test(match[3]) ? "comment-slop" : "suppression";
    findings.push({ file: relativeTo(root, match[1]), line: Number(match[2]), category, code: "suppression", message: match[3] });
  }
  return findings;
}

/** ruff `--output-format json`. */
export function parseRuff(json, root) {
  return JSON.parse(json || "[]").flatMap((item) => {
    const category = RUFF_CODES[item.code];
    if (category === undefined) return [];
    return [{ file: relativeTo(root, item.filename), line: item.location?.row ?? 1, category, code: item.code, message: item.message }];
  });
}

/** vulture lines: `path:12: unused function 'x' (60% confidence)`. */
export function parseVulture(output, root) {
  const findings = [];
  for (const line of output.split(/\r?\n/)) {
    const match = /^(.+?):(\d+): (unused .+?) \((\d+)% confidence\)$/.exec(line);
    if (match === null) continue;
    const confidence = Number(match[4]);
    // Imports and plain variables are ruff's job; vulture adds the functions, classes and methods nothing calls.
    if (/^unused (import|variable)/.test(match[3])) continue;
    const reason = /^unused (function|method|class|property|attribute)/.test(match[3]) ? " (a decorator or the framework may call it)" : "";
    findings.push({ file: relativeTo(root, match[1]), line: Number(match[2]), category: "dead-code", code: `vulture-${confidence}`, message: `${match[3]}, ${confidence}% sure${reason}` });
  }
  return findings;
}

/** oxlint `--format unix`: `path:3:7: message [Error/no-empty]`. */
export function parseOxlint(output, root) {
  const findings = [];
  for (const line of output.split(/\r?\n/)) {
    const match = /^(.+?):(\d+):\d+: (.+) \[(?:Error|Warning)\/(?:eslint\(|oxc\()?([\w-]+)\)?\]$/.exec(line);
    if (match === null) continue;
    const category = OXLINT_RULES[match[4]];
    if (category === undefined) continue;
    findings.push({ file: relativeTo(root, match[1]), line: Number(match[2]), category, code: match[4], message: match[3] });
  }
  return findings;
}

/** knip `--reporter json`: unused files, exports, types and dependencies. */
export function parseKnip(json, root, folder = root) {
  const data = JSON.parse(json || "{}");
  const findings = [];
  const add = (file, line, code, message) => findings.push({ file: relativeTo(root, resolve(folder, file)), line, category: "dead-code", code, message });
  const unusedFile = "no other file imports this file (an entry file the framework loads by name is fine)";
  for (const file of data.files ?? []) add(file, 1, "unused-file", unusedFile);
  for (const issue of data.issues ?? []) {
    for (const item of issue.files ?? []) add(item.name ?? issue.file, 1, "unused-file", unusedFile);
    for (const item of issue.exports ?? []) add(issue.file, item.line ?? 1, "unused-export", `export '${item.name}' is not imported anywhere`);
    for (const item of issue.types ?? []) add(issue.file, item.line ?? 1, "unused-type", `exported type '${item.name}' is not imported anywhere`);
    for (const item of issue.dependencies ?? []) add(issue.file, item.line ?? 1, "unused-dependency", `dependency '${item.name}' is never imported`);
    for (const item of issue.devDependencies ?? []) add(issue.file, item.line ?? 1, "unused-dev-dependency", `dev dependency '${item.name}' is never imported`);
  }
  return findings;
}

function relativeTo(root, file) {
  const absolute = resolve(root, file);
  return norm(relative(root, absolute) || file);
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "", error: result.error };
}

function version(command, args) {
  const result = run(command, args, process.cwd());
  return result.error === undefined ? result.stdout.trim().split(/\r?\n/)[0] : undefined;
}

/** Runs each tool that is installed, and notes each one that is not. Never writes inside `root`. */
export function audit(root, toolsDir) {
  const tools = toolPaths(toolsDir);
  const files = projectFiles(root);
  const findings = [];
  const ran = [];
  const notRun = [];
  const note = (name, reason) => notRun.push({ name, reason });

  if (files.python) {
    if (existsSync(tools.ruff)) {
      const excludes = SKIPPED.flatMap((name) => ["--extend-exclude", name]);
      const select = ["F401", "F841", "ARG", "E722", "BLE001", "S110", "SIM105", "T20", "ERA001"].join(",");
      const result = run(tools.ruff, ["check", "--isolated", "--no-cache", "--output-format", "json", "--select", select, ...excludes, "."], root);
      findings.push(...parseRuff(result.stdout, root));
      ran.push({ name: "ruff", version: version(tools.ruff, ["--version"]) });
    } else note("ruff", "not installed");
    if (existsSync(tools.vulture)) {
      const result = run(tools.vulture, [".", "--min-confidence", "60", "--exclude", vultureExcludes()], root);
      findings.push(...parseVulture(result.stdout, root));
      ran.push({ name: "vulture", version: version(tools.vulture, ["--version"]) });
    } else note("vulture", "not installed");
    const python = IS_WINDOWS ? "python" : "python3";
    const result = run(python, ["-I", join(ASSETS, "python", "check_suppressions.py"), "."], root);
    findings.push(...parseSuppressionLines(result.stdout, root));
    ran.push({ name: "check_suppressions.py" });
  }

  if (files.script) {
    const empty = join(HERE, "empty-oxlintrc.json");
    if (existsSync(tools.oxlint)) {
      const rules = Object.keys(OXLINT_RULES).flatMap((rule) => ["-D", rule]);
      const result = run(process.execPath, [tools.oxlint, "-c", empty, "--format", "unix", ...rules, "."], root);
      findings.push(...parseOxlint(result.stdout, root));
      ran.push({ name: "oxlint" });
    } else note("oxlint", "not installed");
    if (existsSync(tools.knip)) {
      const folders = packageFolders(root);
      if (folders.length === 0) note("knip", "no package.json found, so it cannot tell what the project imports");
      for (const folder of folders) {
        const result = run(process.execPath, [tools.knip, "--directory", folder, "--reporter", "json", "--no-progress"], folder);
        if (result.stdout.trim().startsWith("{")) {
          findings.push(...parseKnip(result.stdout, root, folder).filter((finding) => ownerFolder(root, finding.file, folders) === folder));
          ran.push({ name: `knip (${norm(relative(root, folder)) || "."})` });
        } else note(`knip (${norm(relative(root, folder)) || "."})`, `gave no report: ${(result.stderr || result.stdout).trim().split(/\r?\n/)[0] ?? "unknown"}`);
      }
    } else note("knip", "not installed");
    const result = run(process.execPath, [join(ASSETS, "typescript", "check-suppressions.mjs"), "."], root);
    findings.push(...parseSuppressionLines(result.stdout, root));
    ran.push({ name: "check-suppressions.mjs" });
  }

  const seen = new Set();
  const unique = findings.filter((finding) => {
    const key = `${finding.file}:${finding.line}:${finding.code}:${finding.message}`;
    const inSkipped = finding.file.split("/").some((part) => SKIPPED.includes(part));
    return !inSkipped && !OWN_TOOLS.test(finding.file) && !seen.has(key) && seen.add(key);
  });
  return { root, findings: unique, ran, notRun, languages: files };
}

const NOT_CHECKED = [
  "Duplicate functions and layers that only wrap another layer: no reliable detector exists yet, so they are not reported.",
  "Whether the code is correct, tested or secure: this audit finds waste, not bugs.",
];

export function renderReport(result) {
  const lines = [`# Code audit of ${norm(result.root)}`, ""];
  const total = result.findings.length;
  lines.push(`${total} finding${total === 1 ? "" : "s"}. Nothing in the project was changed.`, "");
  lines.push("## By kind", "");
  for (const [key, info] of Object.entries(CATEGORIES)) {
    const count = result.findings.filter((finding) => finding.category === key).length;
    if (count > 0) lines.push(`- ${info.title}: ${count} (${info.advice})`);
  }
  const perFile = new Map();
  for (const finding of result.findings) perFile.set(finding.file, (perFile.get(finding.file) ?? 0) + 1);
  const worst = [...perFile].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  if (worst.length > 0) lines.push("", "## Files with the most findings", "", ...worst.map(([file, count]) => `- ${file}: ${count}`));
  for (const [key, info] of Object.entries(CATEGORIES)) {
    const items = result.findings.filter((finding) => finding.category === key).sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
    if (items.length === 0) continue;
    lines.push("", `## ${info.title}`, "", `_${info.advice}_`, "");
    if (key === "leftover") {
      // One line per file: a command-line tool prints on purpose, and a line per print drowns the rest.
      const byFile = new Map();
      for (const item of items) byFile.set(item.file, [...(byFile.get(item.file) ?? []), item.line]);
      for (const [file, at] of byFile) lines.push(`- ${file}: ${at.length} place${at.length === 1 ? "" : "s"} (line ${at.slice(0, 5).join(", ")}${at.length > 5 ? ", ..." : ""})`);
      continue;
    }
    for (const item of items) lines.push(`- ${item.file}:${item.line}: [${item.code}] ${item.message}`);
  }
  lines.push("", "## Tools", "");
  for (const tool of result.ran) lines.push(`- ran: ${tool.name}${tool.version ? ` (${tool.version})` : ""}`);
  for (const tool of result.notRun) lines.push(`- NOT run: ${tool.name}, ${tool.reason}`);
  lines.push("", "## Not checked", "", ...NOT_CHECKED.map((text) => `- ${text}`));
  return lines.join("\n");
}

function installTools(toolsDir) {
  const npm = IS_WINDOWS ? "npm.cmd" : "npm";
  const steps = [
    ["npm", npm, ["install", "--prefix", toolsDir, "--no-audit", "--no-fund", "knip", "oxlint"]],
    ["python venv", "uv", ["venv", join(toolsDir, "venv")]],
    ["ruff and vulture", "uv", ["pip", "install", "--python", join(toolsDir, "venv"), "ruff", "vulture"]],
  ];
  for (const [label, command, args] of steps) {
    console.log(`installing ${label} into ${toolsDir}`);
    const result = spawnSync(command, args, { stdio: "inherit", shell: IS_WINDOWS && command === npm });
    if (result.status !== 0) return result.status ?? 1;
  }
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const take = (flag) => {
    const at = args.indexOf(flag);
    if (at === -1) return undefined;
    const [, value] = args.splice(at, 2);
    return value;
  };
  const toolsDir = resolve(take("--tools-dir") ?? defaultToolsDir());
  const installAt = args.indexOf("--install-tools");
  if (installAt !== -1) {
    args.splice(installAt, 1);
    process.exit(installTools(toolsDir));
  }
  const asJson = args.includes("--json");
  const target = resolve(args.find((arg) => !arg.startsWith("--")) ?? ".");
  if (!existsSync(target) || !statSync(target).isDirectory()) {
    console.error(`Not a folder: ${target}`);
    process.exit(2);
  }
  const result = audit(target, toolsDir);
  console.log(asJson ? JSON.stringify(result, null, 2) : renderReport(result));
}
