import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// The quickstart recipes, the skill's parts table and the /nocorners:new command must name the same parts.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = join(ROOT, "skills/quickstart");
const PARTS = join(SKILL, "parts");
const SECTIONS = ["Kind", "Folder", "Generate", "Shape it", "Connect", "Run", "Verify"];

const partNames = () =>
  readdirSync(PARTS)
    .filter((name) => name.endsWith(".md"))
    .map((name) => basename(name, ".md"))
    .sort();
const recipe = (part) => readFileSync(join(PARTS, `${part}.md`), "utf8");
const headings = (text) => [...text.matchAll(/^## (.+)$/gm)].map((match) => match[1].trim());

function kindOf(text) {
  const after = text.split(/^## Kind$/m)[1] ?? "";
  return after.split("\n").map((line) => line.trim()).find((line) => line !== "") ?? "";
}

/** Rows of the `## Parts` table in SKILL.md: part name and kind. */
function tableRows() {
  const section = readFileSync(join(SKILL, "SKILL.md"), "utf8").split(/^## Parts$/m)[1]?.split(/^## /m)[0] ?? "";
  return [...section.matchAll(/^\|\s*\[`([\w-]+)`\]\(parts\/[\w-]+\.md\)\s*\|\s*(\w+)\s*\|/gm)].map((match) => ({ part: match[1], kind: match[2] }));
}

test("every_part_has_the_recipe_sections_in_order", () => {
  assert.ok(partNames().length > 0);
  for (const part of partNames()) assert.deepEqual(headings(recipe(part)), SECTIONS, part);
});

test("kind_is_frontend_or_backend", () => {
  for (const part of partNames()) assert.match(kindOf(recipe(part)), /^(frontend|backend)$/, part);
});

test("the_skill_lists_exactly_the_parts_that_exist", () => {
  const rows = tableRows();
  assert.deepEqual(rows.map((row) => row.part).sort(), partNames());
  for (const { part, kind } of rows) assert.equal(kind, kindOf(recipe(part)), part);
});

test("the_command_names_every_part", () => {
  const command = readFileSync(join(ROOT, "commands/new.md"), "utf8");
  for (const part of partNames()) assert.ok(command.includes(`\`${part}\``), part);
});

test("recipes_pin_no_framework_versions", () => {
  for (const part of partNames()) {
    const text = recipe(part);
    assert.doesNotMatch(text, /@\d/, `${part} pins an npm version; use @latest`);
    assert.doesNotMatch(text, /==\d/, `${part} pins a Python version`);
  }
});

test("frontend_recipes_generate_into_the_folder_they_are_given", () => {
  // A frontend can be the first (web/) or the second (admin/), so its commands name `<folder>`, never `web`.
  for (const part of partNames().filter((name) => kindOf(recipe(name)) === "frontend")) {
    const generate = recipe(part).split(/^## Generate$/m)[1].split(/^## /m)[0];
    assert.match(generate, /@latest <folder>/, part);
    assert.doesNotMatch(generate, /@latest web\b/, part);
  }
});

test("an_empty_folder_may_hold_what_the_os_and_claude_code_create", () => {
  // macOS writes .DS_Store and Claude Code writes .claude/ before the first command runs; neither is a project.
  const check = readFileSync(join(SKILL, "SKILL.md"), "utf8").split("**Check the folder.**")[1].split("\n")[0];
  for (const entry of [".git", ".DS_Store", ".claude/", ".vscode/", "CLAUDE.md"]) assert.ok(check.includes(`\`${entry}\``), entry);
});

test("frontend_recipes_use_the_skills_folder_layout", () => {
  // frontend-react components.md: UI lives in components/<feature>/ with its tests, the API client in lib/api-client/.
  // The skeleton is copied by every later feature, so its health UI sits in components/health/, not loose in components/.
  for (const part of partNames().filter((name) => kindOf(recipe(name)) === "frontend")) {
    const text = recipe(part);
    assert.match(text, /src\/components\/health\//, part);
    assert.match(text, /src\/lib\/api-client\//, part);
    assert.doesNotMatch(text, /src\/components\/(?!health\/)[A-Z]\w*\.tsx/, `${part}: a component outside its feature folder`);
    assert.doesNotMatch(text, /src\/hooks\//, `${part}: the skills have no hooks/ folder`);
  }
});

test("the_root_gitignore_covers_what_no_part_ignores", () => {
  // uv init --vcs none writes no .gitignore, so Python's caches must be named at the root.
  const step = readFileSync(join(SKILL, "SKILL.md"), "utf8").split("**Root files.**")[1].split("\n")[0];
  for (const entry of [".env", ".claude/.guardrails-state/", "__pycache__/"]) assert.ok(step.includes(`\`${entry}\``), entry);
});
