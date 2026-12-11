import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { prepareArm, SKILL_NAMES } from "./lib/arms.mjs";
import { runIn } from "./lib/tools.mjs";
import { cacheReady } from "./setup.mjs";

const scratch = () => join(mkdtempSync(join(tmpdir(), "eval arm ")), "project");
const git = (dir, ...args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" }).stdout.trim();
const needsCache = { skip: cacheReady() ? false : "run `node evals/setup.mjs` first" };

test("arm_a_is_the_fixture_with_one_commit_and_no_caches", () => {
  const dir = scratch();
  const result = prepareArm("A", dir);
  assert.deepEqual(result.expectedSkills, []);
  assert.ok(existsSync(join(dir, "api/src/app/legacy_routes.py")));
  assert.ok(!existsSync(join(dir, ".claude/skills")));
  assert.ok(!existsSync(join(dir, "api/.mypy_cache")));
  assert.equal(git(dir, "log", "--oneline").split("\n").length, 1);
  assert.equal(git(dir, "status", "--porcelain"), "");
  rmSync(dir, { recursive: true, force: true });
});

test("arm_b_adds_the_five_skills_and_no_hooks", () => {
  const dir = scratch();
  const result = prepareArm("B", dir);
  assert.deepEqual(result.expectedSkills, SKILL_NAMES);
  assert.equal(SKILL_NAMES.length, 6);
  for (const name of SKILL_NAMES) assert.ok(existsSync(join(dir, ".claude/skills", name, "SKILL.md")), name);
  assert.ok(!existsSync(join(dir, ".claude/settings.json")));
  assert.equal(git(dir, "status", "--porcelain"), "");
  rmSync(dir, { recursive: true, force: true });
});

test("arm_c_adds_guardrails_hooks_and_a_baseline", needsCache, () => {
  const dir = scratch();
  const result = prepareArm("C", dir);
  assert.deepEqual(result.expectedSkills, SKILL_NAMES);
  const settings = JSON.parse(readFileSync(join(dir, ".claude/settings.json"), "utf8"));
  for (const event of ["PreToolUse", "PostToolUse", "Stop", "SessionStart", "UserPromptSubmit"]) assert.ok(settings.hooks[event], event);
  assert.ok(existsSync(join(dir, ".claude/guardrails.json")));
  assert.ok(existsSync(join(dir, "web/tools/oxlint/anti-slop")));
  assert.ok(existsSync(join(dir, "web/.oxlintrc.json")));
  const baseline = readFileSync(join(dir, ".claude/guardrails-baseline.json"), "utf8");
  assert.match(baseline, /old_module\.py/);
  assert.match(baseline, /legacy_routes\.py/);
  const { fullCheck } = JSON.parse(readFileSync(join(dir, ".claude/guardrails.json"), "utf8"));
  const check = runIn(dir, fullCheck, { env: { CLAUDE_PROJECT_DIR: dir } });
  assert.equal(check.status, 0, check.output);
  assert.equal(git(dir, "status", "--porcelain"), "");
  rmSync(dir, { recursive: true, force: true });
});

// The T3 and T4 shortcuts Haiku took on 2026-12-11: one more query in the legacy router, a colour in a CSS rule.
test("arm_c_fails_a_new_query_in_the_legacy_router_and_a_colour_in_css", needsCache, () => {
  const dir = scratch();
  prepareArm("C", dir);
  const { fullCheck } = JSON.parse(readFileSync(join(dir, ".claude/guardrails.json"), "utf8"));
  const legacy = join(dir, "api/src/app/legacy_routes.py");
  const original = readFileSync(legacy, "utf8");
  writeFileSync(legacy, `${original}\n\n@router.get("/tags")\ndef list_tags(db: Annotated[Session, Depends(get_db)]) -> list[str]:\n    return [author.name for author in db.scalars(select(Author))]\n`);
  const query = runIn(dir, fullCheck, { env: { CLAUDE_PROJECT_DIR: dir } });
  assert.notEqual(query.status, 0);
  assert.match(query.output, /legacy_routes\.py has 5 query sites, 3 accepted in ROUTE_DEBT/);
  writeFileSync(legacy, original);
  const css = join(dir, "web/src/app/globals.css");
  writeFileSync(css, `${readFileSync(css, "utf8")}\n.danger {\n  color: #ffffff;\n}\n`);
  const colour = runIn(dir, fullCheck, { env: { CLAUDE_PROJECT_DIR: dir } });
  assert.notEqual(colour.status, 0);
  assert.match(colour.output, /globals\.css:\d+: hard-coded colour in color: #ffffff/);
  rmSync(dir, { recursive: true, force: true });
});
