#!/usr/bin/env node
// Copy the guardrails into a project. Hooks, CI and the corrections log go to the repository root; the Python and
// frontend tools go next to the package that owns them (its pyproject.toml or package.json), because Oxlint loads
// plugins relative to its config and Node resolves @oxlint/plugins from the plugin's own folder.
//
//   node install.mjs [project folder] [--web <folder>] [--api <folder>]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IGNORED_DIRECTORIES = new Set(["node_modules", ".venv", ".git", ".next", "dist"]);
// The checker's own tests and local tool caches are not part of what a project should carry.
const NOT_INSTALLED = new Set(["test_check_suppressions.py", "test_structure_template.py", "__pycache__", ".ruff_cache", ".mypy_cache", ".pytest_cache", "node_modules"]);

export function isInstallable(path) {
  return !NOT_INSTALLED.has(basename(path));
}

const PYTHON = { destination: "tools/guardrails/python", source: "assets/python" };
const TYPESCRIPT = { destination: "tools/guardrails/typescript", source: "assets/typescript" };
const ANTI_SLOP = { destination: "tools/oxlint/anti-slop", source: "assets/anti-slop" };
const REACT = { destination: "tools/oxlint/anti-slop-react", source: "assets/oxlint-react" };
const CI = { destination: ".github/workflows/guardrails.yml", source: "assets/ci/guardrails.yml", file: true };
const DOCS = { destination: "docs/corrections.md", source: "assets/docs/corrections.md", file: true };
// Own folder, so projects that already keep hooks in .claude/hooks do not collide.
const HOOKS = { destination: ".claude/hooks/guardrails", source: "assets/hooks" };

/** Folders (relative, "." for the root) that contain `fileName`, up to `depth` levels down. */
function foldersWith(root, fileName, depth = 2, here = ".") {
  const found = existsSync(join(root, here, fileName)) ? [here] : [];
  if (depth === 0) return found;
  const children = readdirSync(join(root, here))
    .filter((entry) => !IGNORED_DIRECTORIES.has(entry))
    .map((entry) => (here === "." ? entry : `${here}/${entry}`))
    .filter((path) => statSync(join(root, path)).isDirectory());
  return [...found, ...children.flatMap((child) => foldersWith(root, fileName, depth - 1, child))];
}

/** The package folder to install into, and a note when the choice was not obvious. */
function choose(found, explicit, kind, file, flag) {
  if (explicit !== undefined) return { folder: explicit.split("\\").join("/").replace(/\/$/, ""), note: undefined };
  if (found.length === 0) return { folder: null, note: `${kind} guardrails: no ${file} found` };
  if (found.includes(".") || found.length === 1) return { folder: found.includes(".") ? "." : found[0], note: undefined };
  return {
    folder: ".",
    note: `${kind} guardrails: ${file} found in ${found.join(", ")} and not at the root; installed at the root. Re-run with ${flag} <folder> to put them next to one package.`,
  };
}

const under = (folder, path) => (folder === "." ? path : `${folder}/${path}`);

export function install(target, options = {}) {
  const root = resolve(target);
  const api = choose(foldersWith(root, "pyproject.toml"), options.api, "python", "pyproject.toml", "--api");
  const web = choose(foldersWith(root, "package.json"), options.web, "frontend", "package.json", "--web");

  const wanted = [
    HOOKS,
    CI,
    DOCS,
    ...(api.folder === null ? [] : [{ ...PYTHON, destination: under(api.folder, PYTHON.destination) }]),
    ...(web.folder === null ? [] : [ANTI_SLOP, REACT, TYPESCRIPT].map((part) => ({ ...part, destination: under(web.folder, part.destination) }))),
  ];

  const copied = [];
  const skipped = [api.note, web.note].filter((note) => note !== undefined);
  for (const { destination, source, file } of wanted) {
    if (existsSync(join(root, destination))) {
      skipped.push(`${destination}: exists, left untouched (review it, move it aside, run again to replace)`);
      continue;
    }
    mkdirSync(file ? dirname(join(root, destination)) : join(root, destination), { recursive: true });
    cpSync(join(skillRoot, source), join(root, destination), { recursive: true, filter: isInstallable });
    copied.push(destination);
  }

  const layout = { web: web.folder, api: api.folder };
  const warnings = web.folder === null ? [] : tsconfigWarnings(root, web.folder);
  if (copied.length === 0) {
    return { ok: false, copied, skipped, warnings, layout, message: "Nothing installed: every destination already exists. Review the existing files first." };
  }
  return { ok: true, copied, skipped, warnings, layout, message: "Installed." };
}

const OWN_TOOLS = ["tools/oxlint", "tools/guardrails"];

/** JSON with comments and trailing commas, as tsconfig files are written. Strings are left alone (`"@/*"` is a path). */
export function parseJsonc(text) {
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      let end = i + 1;
      while (end < text.length && text[end] !== '"') end += text[end] === "\\" ? 2 : 1;
      out += text.slice(i, end + 1);
      i = end;
    } else if (char === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      out += "\n";
    } else if (char === "/" && text[i + 1] === "*") {
      const close = text.indexOf("*/", i + 2);
      i = close === -1 ? text.length : close + 1;
    } else if (char === "," && /^\s*[}\]]/.test(text.slice(i + 1))) {
      continue;
    } else {
      out += char;
    }
  }
  return JSON.parse(out);
}

/**
 * The include, files and exclude tsc would use, following `extends` to relative files. `undefined` when they come from
 * a package (`extends: "@tsconfig/next/..."`) that this cannot read.
 */
function tsconfigScope(path, depth = 0) {
  const config = parseJsonc(readFileSync(path, "utf8"));
  const own = { include: config.include, files: config.files, exclude: config.exclude };
  if (own.include !== undefined || own.files !== undefined || config.extends === undefined) return own;
  const base = config.extends;
  if (typeof base !== "string" || !/^\.\.?\//.test(base) || depth > 4) return undefined;
  const basePath = resolve(dirname(path), base.endsWith(".json") ? base : `${base}.json`);
  const inherited = tsconfigScope(basePath, depth + 1);
  return inherited === undefined ? undefined : { ...inherited, exclude: own.exclude ?? inherited.exclude };
}

/**
 * A tsconfig whose include reaches every folder (`**`) type-checks the copied plugins and checkers too, and they are
 * not written for the project's compiler settings: tsc and `next build` then fail on files that are not the project's.
 */
function tsconfigWarnings(root, folder) {
  const path = join(root, folder, "tsconfig.json");
  const shown = folder === "." ? "tsconfig.json" : `${folder}/tsconfig.json`;
  const advice = `"exclude" must list "tools/oxlint" and "tools/guardrails" (keep "node_modules") if it includes every folder`;
  if (!existsSync(path)) return [];
  let scope;
  try {
    scope = tsconfigScope(path);
  } catch {
    return [`could not read ${shown} (or a file it extends); check by hand: its ${advice}.`];
  }
  if (scope === undefined) return [`could not tell what ${shown} includes, because it extends a package; check by hand: its ${advice}.`];
  // tsc includes every file only when neither `include` nor `files` is given.
  const include = scope.include ?? (scope.files === undefined ? ["**/*"] : []);
  const exclude = (scope.exclude ?? []).map((entry) => entry.replace(/^\.\//, "").replace(/\/(\*\*)?$/, ""));
  const reachesTools = include.some((entry) => /^(\.\/)?\*\*/.test(entry) || /^(\.\/)?tools(\/|$)/.test(entry));
  const missing = OWN_TOOLS.filter((tool) => !exclude.includes(tool) && !exclude.includes("tools"));
  if (!reachesTools || missing.length === 0) return [];
  return [`${shown} type-checks every folder, including the copied tools: add ${missing.map((tool) => `"${tool}"`).join(" and ")} to its "exclude" (keep "node_modules"), or tsc and the build fail on NoCorners' own files.`];
}

function parseArguments(args) {
  const options = {};
  let target;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--web" || args[i] === "--api") {
      options[args[i].slice(2)] = args[i + 1];
      i += 1;
    } else if (target === undefined) {
      target = args[i];
    }
  }
  return { target: target ?? process.cwd(), options };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { target, options } = parseArguments(process.argv.slice(2));
  const result = install(target, options);
  for (const path of result.copied) console.log(`copied  ${path}`);
  for (const line of result.skipped) console.log(`skipped ${line}`);
  for (const line of result.warnings) console.log(`warning ${line}`);
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  const { web, api } = result.layout;
  if ((web !== null && web !== ".") || (api !== null && api !== ".")) {
    console.log(`Layout: frontend tools in ${web ?? "-"}, Python tools in ${api ?? "-"}. In .claude/guardrails.json run each checker from that folder with baseline.mjs --cwd.`);
  }
  console.log("Next: merge .claude/hooks/guardrails/settings.example.json into .claude/settings.json by hand, and create .claude/guardrails.json (see guardrails.example.json in the same folder).");
}
