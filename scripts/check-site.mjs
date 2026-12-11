#!/usr/bin/env node
// The website's checks, run by this repository's guardrails and CI: its type check, its tests (which include the
// ui-design rules in rules.test.tsx and globals.test.ts) and the CSS colour checker.
// Without site/node_modules it can only check what does not need them: a change to site/ then fails with what to
// run, and a session that did not touch the site passes with a note.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const CSS_COLOURS = join(repo, "skills/setup-guardrails/assets/typescript/check-css-colours.mjs");

function run(command, cwd) {
  const result = spawnSync(command, { cwd, shell: true, encoding: "utf8" });
  return { status: result.status ?? 1, output: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

export function siteChanged(cwd = repo) {
  const status = spawnSync("git", ["status", "--porcelain", "--", "site"], { cwd, encoding: "utf8" });
  return (status.stdout ?? "").trim() !== "";
}

export function checkSite({ root = repo } = {}) {
  const folder = join(root, "site");
  const steps = [["css-colours", `node "${CSS_COLOURS}" src`]];
  if (existsSync(join(folder, "node_modules"))) {
    steps.push(["typecheck", "npm run --silent typecheck"], ["tests", "npm test --silent"]);
  } else if (siteChanged(root)) {
    return { status: 1, output: "site/ has changes but no site/node_modules, so its type check and tests cannot run. Run `npm ci` in site/, then try again." };
  }
  for (const [name, command] of steps) {
    const result = run(command, folder);
    if (result.status !== 0) return { status: 1, output: `site ${name} failed:\n${result.output.trim()}` };
  }
  const skipped = steps.length === 1 ? " (type check and tests skipped: no site/node_modules and site/ is unchanged)" : "";
  return { status: 0, output: `site checks passed${skipped}` };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const result = checkSite();
  console[result.status === 0 ? "log" : "error"](result.output);
  process.exit(result.status);
}
