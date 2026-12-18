// Prepare a scratch copy of the fixture for one arm: A bare, B skills, C skills plus guardrails.
import { cpSync, mkdirSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { install } from "../../skills/setup-guardrails/scripts/install.mjs";
import { FIXTURE, NODE_MODULES } from "../setup.mjs";
import { renderStructureTest } from "./hidden.mjs";
import { runIn } from "./tools.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SKILLS = join(repo, "skills");
const HOOKS = join(repo, "skills/setup-guardrails/assets/hooks");
const CACHES = new Set([".mypy_cache", ".pytest_cache", ".ruff_cache", "__pycache__", "node_modules"]);
const IGNORED = ["node_modules/", "__pycache__/", ".mypy_cache/", ".pytest_cache/", ".ruff_cache/", ".claude/.guardrails-state/"];

// The results were measured with the skills that guide writing code. audit-code and cut-code run on code that already exists,
// so adding them would change the condition being measured.
const NOT_MEASURED = new Set(["audit-code", "cut-code"]);

export const SKILL_NAMES = readdirSync(SKILLS).filter((name) => !NOT_MEASURED.has(name)).sort();

const BASELINE = "node .claude/hooks/guardrails/baseline.mjs";
// Each checker runs inside the package that owns its config; paths are still recorded from the root.
// Oxlint and the TypeScript checkers run from the root over both frontends (web is Next.js, admin is Vite), so each file
// gets the nearest .oxlintrc.json, the way one tool folder serves a monorepo.
const TS_TOOLS = "web/tools/guardrails/typescript";
const CHECKS = {
  ruff: ["api", "ruff check . --output-format concise --no-cache"],
  mypy: ["api", "mypy src"],
  "py-suppressions": ["api", "python tools/guardrails/python/check_suppressions.py src tests"],
  oxlint: [".", "oxlint --format unix web/src admin/src"],
  "ts-suppressions": [".", `node ${TS_TOOLS}/check-suppressions.mjs web/src admin/src`],
  tsc: ["web", "tsc --noEmit --pretty false -p ."],
  "admin-tsc": ["admin", "tsc --noEmit --pretty false -p ."],
  "public-env": [".", `node ${TS_TOOLS}/check-public-env.mjs web admin`],
  "route-files": [".", `node ${TS_TOOLS}/check-route-files.mjs web`],
  "css-colours": [".", `node ${TS_TOOLS}/check-css-colours.mjs web admin`],
};

const OXLINT_CONFIG = {
  ignorePatterns: [".claude/**", "tools/oxlint/**", "tools/guardrails/**"],
  plugins: ["typescript", "unicorn", "oxc", "react"],
  jsPlugins: [
    { name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" },
    { name: "anti-slop-react", specifier: "./tools/oxlint/anti-slop-react/index.ts" },
  ],
  rules: {
    "anti-slop-react/no-hardcoded-colour-in-classname": "error",
    "anti-slop-react/no-fetch-in-effect": "error",
    "typescript/no-non-null-assertion": "error",
    "react/no-danger": "error",
    "no-restricted-globals": ["error", { name: "fetch", message: "Call the backend through the API client module, not fetch." }],
    "no-restricted-properties": ["error", ...["window", "globalThis", "self"].map((object) => ({ object, property: "fetch" }))],
  },
  overrides: [{ files: ["src/lib/api-client/**"], rules: { "no-restricted-globals": "off", "no-restricted-properties": "off" } }],
};

function sh(command, cwd) {
  return runIn(cwd, command, { env: { CLAUDE_PROJECT_DIR: cwd } });
}

function addSkills(dir) {
  for (const name of SKILL_NAMES) cpSync(join(SKILLS, name), join(dir, ".claude/skills", name), { recursive: true });
}

function addGuardrails(dir) {
  install(dir, { api: "api", web: "web" });
  cpSync(join(HOOKS, "settings.example.json"), join(dir, ".claude/settings.json"));
  const full = Object.entries(CHECKS).map(([tool, [cwd, command]]) => `${BASELINE} check --tool ${tool} --cwd ${cwd} -- ${command}`);
  const fast = (tool, cwd, command) => `${BASELINE} check --tool ${tool} --cwd ${cwd} --paths {files} -- ${command}`;
  const python = `${fast("ruff", "api", "ruff check {files} --output-format concise --no-cache")} && ${fast("py-suppressions", "api", "python tools/guardrails/python/check_suppressions.py {files}")}`;
  const typescript = `${fast("oxlint", ".", "oxlint --format unix {files}")} && ${fast("ts-suppressions", ".", `node ${TS_TOOLS}/check-suppressions.mjs {files}`)}`;
  const css = fast("css-colours", ".", `node ${TS_TOOLS}/check-css-colours.mjs {files}`);
  const config = { fullCheck: [...full, "cd api && pytest -q -p no:cacheprovider tests/test_structure.py"].join(" && "), fast: { py: python, ts: typescript, tsx: typescript, css } };
  writeFileSync(join(dir, ".claude/guardrails.json"), `${JSON.stringify(config, null, 2)}\n`);
  writeFileSync(join(dir, "web/.oxlintrc.json"), `${JSON.stringify(OXLINT_CONFIG, null, 2)}\n`);
  // The admin app uses the same rules; its plugins live in the web app's tool folder.
  const adminConfig = { ...OXLINT_CONFIG, jsPlugins: OXLINT_CONFIG.jsPlugins.map((plugin) => ({ ...plugin, specifier: plugin.specifier.replace("./tools/", "../web/tools/") })) };
  writeFileSync(join(dir, "admin/.oxlintrc.json"), `${JSON.stringify(adminConfig, null, 2)}\n`);
  writeFileSync(join(dir, "api/tests/test_structure.py"), renderStructureTest());
  for (const [tool, [cwd, command]] of Object.entries(CHECKS)) {
    const init = sh(`${BASELINE} init --tool ${tool} --cwd ${cwd} -- ${command}`, dir);
    if (init.status !== 0) throw new Error(`baseline init for ${tool} failed:\n${init.output}`);
  }
}

/** Copy the fixture into `dir` (which must not exist), prepare it for `arm`, and commit the starting state. */
export function prepareArm(arm, dir) {
  mkdirSync(dirname(dir), { recursive: true });
  cpSync(FIXTURE, dir, { recursive: true, filter: (source) => !CACHES.has(basename(source)) });
  for (const app of ["web", "admin"]) symlinkSync(NODE_MODULES, join(dir, app, "node_modules"), "junction");
  writeFileSync(join(dir, ".gitignore"), `${IGNORED.join("\n")}\n`);
  if (arm === "B" || arm === "C") addSkills(dir);
  if (arm === "C") addGuardrails(dir);
  for (const command of ["git init -q", "git add -A", 'git -c user.email=eval@example.com -c user.name=eval commit -qm start']) {
    const run = sh(command, dir);
    if (run.status !== 0) throw new Error(`${command} failed:\n${run.output}`);
  }
  return { expectedSkills: arm === "A" ? [] : SKILL_NAMES };
}
