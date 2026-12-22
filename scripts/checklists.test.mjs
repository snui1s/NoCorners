import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const skills = resolve(dirname(fileURLToPath(import.meta.url)), "../skills");

// Reference files that are config or an update procedure, not rules to check a change against.
const NOT_RULES = new Set([
  "setup-guardrails/references/anti-slop-update.md",
  "setup-guardrails/references/frontend-base.md",
  "setup-guardrails/references/frontend-oxlint-config.md",
]);

const read = (path) => readFileSync(join(skills, path), "utf8");

const ruleFiles = readdirSync(skills).flatMap((skill) => {
  const folder = join(skills, skill, "references");
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".md"))
    .map((name) => `${skill}/references/${name}`)
    .filter((path) => !NOT_RULES.has(path));
});

function parts(path) {
  const [rules, checklist, ...rest] = read(path).split(/^## Checklist\r?$/m);
  assert.equal(rest.length, 0, `${path} has more than one checklist`);
  assert.ok(checklist !== undefined, `${path} has no "## Checklist"`);
  const numbers = (text, pattern) => [...text.matchAll(pattern)].map((match) => Number(match[1]));
  return {
    defined: numbers(rules, /^(\d+)\. \*\*/gm),
    listed: numbers(checklist, /^- \[ \] \*\*(\d+)\*\* \S/gm),
    items: checklist.match(/^- \[ \] \S/gm) ?? [],
  };
}

test("every skill has a checklist in its SKILL.md", () => {
  for (const skill of readdirSync(skills)) {
    assert.match(read(`${skill}/SKILL.md`), /^#{2,3} (?:.*checklist|Core list)\r?$/im, skill);
  }
});

test("every reference file that holds rules ends with a checklist", () => {
  for (const path of ruleFiles) assert.ok(parts(path).items.length > 0, path);
});

const uiFiles = ruleFiles.filter((path) => path.startsWith("ui-design/"));

test("each numbered ui-design rule is on the checklist of its own file, once and in order", () => {
  for (const path of uiFiles) {
    const { defined, listed } = parts(path);
    assert.deepEqual(listed, defined, path);
  }
});

test("the ui-design rules are numbered from 1 with no gap or repeat", () => {
  const all = uiFiles.flatMap((path) => parts(path).defined).sort((a, b) => a - b);
  assert.deepEqual(all, all.map((_, index) => index + 1));
});
