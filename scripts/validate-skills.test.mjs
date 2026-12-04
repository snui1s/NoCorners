import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { validateSkill } from "./validate-skills.mjs";

function makeSkill(dirName, skillMd) {
  const root = mkdtempSync(join(tmpdir(), "skills-"));
  const dir = join(root, dirName);
  mkdirSync(dir);
  writeFileSync(join(dir, "SKILL.md"), skillMd);
  return dir;
}

function frontmatter(name, description) {
  return `---\nname: ${name}\ndescription: ${description}\n---\n\n# Title\n`;
}

test("rejects_name_not_matching_directory", () => {
  const dir = makeSkill("alpha", frontmatter("beta", "Does a thing. Use when needed."));
  const problems = validateSkill(dir);
  assert.ok(problems.some((p) => p.includes("name 'beta' does not match directory 'alpha'")));
});

test("rejects_description_over_1024_chars", () => {
  const dir = makeSkill("alpha", frontmatter("alpha", "x".repeat(1025)));
  const problems = validateSkill(dir);
  assert.ok(problems.some((p) => p.includes("description is 1025 chars")));
});

test("rejects_missing_frontmatter", () => {
  const dir = makeSkill("alpha", "# No frontmatter\n");
  const problems = validateSkill(dir);
  assert.ok(problems.some((p) => p.includes("missing frontmatter")));
});

test("rejects_skill_md_over_120_lines", () => {
  const body = "line\n".repeat(130);
  const dir = makeSkill("alpha", frontmatter("alpha", "Does a thing.") + body);
  const problems = validateSkill(dir);
  assert.ok(problems.some((p) => p.includes("SKILL.md has") && p.includes("max 120")));
});

test("rejects_reference_to_missing_file", () => {
  const dir = makeSkill(
    "alpha",
    frontmatter("alpha", "Does a thing.") + "See [guide](references/guide.md).\n",
  );
  const problems = validateSkill(dir);
  assert.ok(problems.some((p) => p.includes("references/guide.md") && p.includes("does not exist")));
});

test("accepts_valid_skill", () => {
  const dir = makeSkill("alpha", frontmatter("alpha", "Does a thing. Use when needed."));
  assert.deepEqual(validateSkill(dir), []);
});

test("the_command_line_finds_the_skills_folder_when_the_path_has_spaces", () => {
  const base = join(mkdtempSync(join(tmpdir(), "skills-")), "with space");
  mkdirSync(join(base, "scripts"), { recursive: true });
  mkdirSync(join(base, "skills", "alpha"), { recursive: true });
  copyFileSync(fileURLToPath(new URL("./validate-skills.mjs", import.meta.url)), join(base, "scripts", "validate-skills.mjs"));
  writeFileSync(join(base, "skills", "alpha", "SKILL.md"), frontmatter("alpha", "Does a thing."));
  const result = spawnSync(process.execPath, [join(base, "scripts", "validate-skills.mjs")], { cwd: base, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});
