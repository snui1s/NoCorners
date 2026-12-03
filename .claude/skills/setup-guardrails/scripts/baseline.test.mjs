import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { parseViolations, run } from "../assets/hooks/baseline.mjs";

const root = () => {
  const dir = mkdtempSync(join(tmpdir(), "baseline-"));
  mkdirSync(join(dir, ".claude"), { recursive: true });
  return dir;
};

// A command that prints the given lines and exits like a linter: 1 when it printed something.
const prints = (...lines) => {
  const list = JSON.stringify(lines).split('"').join(String.fromCharCode(92) + '"');
  return `node -e "const l=${list};l.forEach(x=>console.log(x));process.exit(l.length?1:0)"`;
};
const baselineOf = (dir) => JSON.parse(readFileSync(join(dir, ".claude/guardrails-baseline.json"), "utf8")).counts;

test("parses_ruff_style_and_checker_style_lines", () => {
  const parsed = parseViolations("app\\routes.py:5:5: S101 Use of `assert` detected\ntools/x.py:3: noqa needs a reason after ' -- '\nFound 2 errors.", process.cwd());
  assert.deepEqual(parsed.map((v) => [v.file, v.rule]), [["app/routes.py", "S101"], ["tools/x.py", "noqa needs a reason after ' -- '"]]);
});

test("init_records_the_baseline_and_lists_the_worst_files_first", () => {
  const dir = root();
  const result = run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "b.py:2:1: S101 x", "b.py:9:1: S101 x") });
  assert.equal(result.code, 0);
  assert.deepEqual(baselineOf(dir), { "a.py::S101": 1, "b.py::S101": 2 });
  assert.ok(result.message.indexOf("b.py") < result.message.indexOf("a.py"));
  assert.ok(existsSync(join(dir, ".claude/known-debt.md")));
});

test("check_passes_when_nothing_got_worse", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x") });
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x") }).code, 0);
});

test("check_ignores_a_violation_that_only_moved_to_another_line", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x") });
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:40:1: S101 x") }).code, 0);
});

test("check_fails_on_an_extra_violation_and_shows_it", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x") });
  const result = run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "a.py:7:1: S101 x") });
  assert.equal(result.code, 1);
  assert.match(result.message, /a\.py/);
  assert.match(result.message, /1 .* 2|was 1.*now 2/s);
});

test("check_fails_on_a_new_file_or_a_new_rule", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x") });
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "new.py:1:1: S101 x") }).code, 1);
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "a.py:2:1: E501 y") }).code, 1);
});

test("check_lowers_the_baseline_when_violations_are_fixed_so_they_cannot_return", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "a.py:2:1: S101 x") });
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x") }).code, 0);
  assert.deepEqual(baselineOf(dir), { "a.py::S101": 1 });
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "a.py:2:1: S101 x") }).code, 1);
  run({ mode: "check", root: dir, paths: null, command: prints() });
  assert.deepEqual(baselineOf(dir), {});
});

test("check_with_paths_compares_only_those_files_and_leaves_the_rest_alone", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "b.py:1:1: S101 x") });
  // Only a.py was checked and it is now clean; b.py is not in scope and must keep its entry.
  assert.equal(run({ mode: "check", root: dir, paths: ["a.py"], command: prints() }).code, 0);
  assert.deepEqual(baselineOf(dir), { "b.py::S101": 1 });
});

test("without_a_baseline_any_violation_fails_and_a_clean_run_passes", () => {
  const dir = root();
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x") }).code, 1);
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints() }).code, 0);
});

test("a_command_that_fails_without_violations_is_an_error_not_a_pass", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x") });
  const result = run({ mode: "check", root: dir, paths: null, command: 'node -e "console.error(\'tool crashed\');process.exit(2)"' });
  assert.equal(result.code, 1);
  assert.match(result.message, /tool crashed/);
});

test("known_debt_lists_files_that_must_not_be_used_as_patterns", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x") });
  const text = readFileSync(join(dir, ".claude/known-debt.md"), "utf8");
  assert.match(text, /a\.py/);
  assert.match(text, /not .*pattern|do not copy/i);
});
