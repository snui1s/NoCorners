import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { parseViolations, run, toolOf } from "../assets/hooks/baseline.mjs";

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

test("parses_typescript_compiler_lines_with_the_error_code_as_the_rule", () => {
  const output = [
    "src/a.ts(10,5): error TS2322: Type 'string' is not assignable to type 'number'.",
    "  The expected type comes from property 'n'.",
    "src\\b.tsx(3,1): error TS7006: Parameter 'x' implicitly has an 'any' type.",
    "Found 2 errors in 2 files.",
  ].join("\n");
  const parsed = parseViolations(output, process.cwd());
  assert.deepEqual(parsed.map((v) => [v.file, v.line, v.rule]), [["src/a.ts", 10, "TS2322"], ["src/b.tsx", 3, "TS7006"]]);
});

test("init_records_the_baseline_and_lists_the_worst_files_first", () => {
  const dir = root();
  const result = run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "b.py:2:1: S101 x", "b.py:9:1: S101 x") });
  assert.equal(result.code, 0);
  assert.deepEqual(baselineOf(dir), { "node::a.py::S101": 1, "node::b.py::S101": 2 });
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
  assert.deepEqual(baselineOf(dir), { "node::a.py::S101": 1 });
  assert.equal(run({ mode: "check", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "a.py:2:1: S101 x") }).code, 1);
  run({ mode: "check", root: dir, paths: null, command: prints() });
  assert.deepEqual(baselineOf(dir), {});
});

test("check_with_paths_compares_only_those_files_and_leaves_the_rest_alone", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x", "b.py:1:1: S101 x") });
  // Only a.py was checked and it is now clean; b.py is not in scope and must keep its entry.
  assert.equal(run({ mode: "check", root: dir, paths: ["a.py"], command: prints() }).code, 0);
  assert.deepEqual(baselineOf(dir), { "node::b.py::S101": 1 });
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

test("parses_oxlint_unix_format_and_keys_on_the_rule_name", () => {
  const line = "src/a.tsx:4:12: This type assertion has no `SAFETY:` justification. [Error/anti-slop(require-safety-comment-for-type-assertion)]";
  const [violation] = parseViolations(line, process.cwd());
  assert.equal(violation.rule, "anti-slop(require-safety-comment-for-type-assertion)");
});

test("parses_mypy_lines_and_keys_on_the_error_code", () => {
  const [violation] = parseViolations('app/service.py:2: error: Incompatible return value type (got "str", expected "int")  [return-value]', process.cwd());
  assert.equal(violation.file, "app/service.py");
  assert.equal(violation.rule, "return-value");
});

test("each_tool_keeps_its_own_part_of_the_baseline", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, tool: "ruff", command: prints("a.py:1:1: S101 x") });
  run({ mode: "init", root: dir, paths: null, tool: "mypy", command: prints("a.py:2: error: bad  [return-value]") });
  assert.deepEqual(baselineOf(dir), { "ruff::a.py::S101": 1, "mypy::a.py::return-value": 1 });
});

test("init_again_replaces_only_that_tools_entries", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, tool: "ruff", command: prints("a.py:1:1: S101 x", "b.py:1:1: S101 x") });
  run({ mode: "init", root: dir, paths: null, tool: "mypy", command: prints("a.py:2: error: bad  [return-value]") });
  run({ mode: "init", root: dir, paths: null, tool: "ruff", command: prints("a.py:1:1: S101 x") });
  assert.deepEqual(baselineOf(dir), { "ruff::a.py::S101": 1, "mypy::a.py::return-value": 1 });
});

test("check_for_one_tool_ignores_and_keeps_the_other_tools_entries", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, tool: "ruff", command: prints("a.py:1:1: S101 x") });
  run({ mode: "init", root: dir, paths: null, tool: "mypy", command: prints("a.py:2: error: bad  [return-value]") });
  assert.equal(run({ mode: "check", root: dir, paths: null, tool: "ruff", command: prints("a.py:1:1: S101 x") }).code, 0);
  assert.deepEqual(baselineOf(dir), { "ruff::a.py::S101": 1, "mypy::a.py::return-value": 1 });
  assert.equal(run({ mode: "check", root: dir, paths: null, tool: "mypy", command: prints("a.py:2: error: bad  [return-value]", "b.py:1: error: new  [return-value]") }).code, 1);
});

test("the_tool_defaults_to_the_first_word_of_the_command", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, command: prints("a.py:1:1: S101 x") });
  assert.ok(Object.keys(baselineOf(dir))[0].startsWith("node::"));
});

test("the_command_line_keeps_arguments_that_contain_spaces_together", () => {
  const dir = root();
  const script = fileURLToPath(new URL("../assets/hooks/baseline.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script, "init", "--tool", "demo", "--", "node", "-e", "console.log('a.py:1:1: S101 has spaces')"], {
    cwd: dir,
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(baselineOf(dir), { "demo::a.py::S101": 1 });
});

test("a_checker_run_inside_a_package_folder_keys_paths_from_the_repository_root", () => {
  const dir = root();
  mkdirSync(join(dir, "apps", "web"), { recursive: true });
  run({ mode: "init", root: dir, cwd: "apps/web", paths: null, tool: "oxlint", command: prints("src/a.ts:1:1: rule x") });
  assert.deepEqual(Object.keys(baselineOf(dir)), ["oxlint::apps/web/src/a.ts::rule x"]);
});

test("paths_given_from_the_root_match_a_checker_run_inside_a_package_folder", () => {
  const dir = root();
  mkdirSync(join(dir, "apps", "web"), { recursive: true });
  run({ mode: "init", root: dir, cwd: "apps/web", paths: null, tool: "oxlint", command: prints("src/a.ts:1:1: rule x") });
  const result = run({ mode: "check", root: dir, cwd: "apps/web", paths: [join(dir, "apps", "web", "src", "a.ts")], tool: "oxlint", command: prints("src/a.ts:1:1: rule x", "src/a.ts:5:1: rule x") });
  assert.equal(result.code, 1);
});

test("tool_names_skip_runner_prefixes_so_checkers_do_not_share_a_section", () => {
  assert.equal(toolOf("uv run ruff check app --output-format concise"), "ruff");
  assert.equal(toolOf("uv run mypy app"), "mypy");
  assert.equal(toolOf("uvx ruff check ."), "ruff");
  assert.equal(toolOf("npx oxlint --format unix ."), "oxlint");
  assert.equal(toolOf("npm exec oxlint -- ."), "oxlint");
  assert.equal(toolOf("pnpm exec oxlint ."), "oxlint");
  assert.equal(toolOf("python -m mypy ."), "mypy");
  assert.equal(toolOf('"C:/proj/.venv/Scripts/ruff.exe" check app'), "ruff");
});

test("a_script_run_by_an_interpreter_is_named_after_the_script", () => {
  assert.equal(toolOf("python tools/guardrails/python/check_suppressions.py app"), "check_suppressions");
  assert.equal(toolOf("uv run python tools/guardrails/python/check_suppressions.py app"), "check_suppressions");
  assert.equal(toolOf("node tools/guardrails/typescript/check-suppressions.mjs src"), "check-suppressions");
});

test("init_through_uv_run_for_two_checkers_keeps_both", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, tool: toolOf("uv run ruff check app"), command: prints("a.py:1:1: S101 x") });
  run({ mode: "init", root: dir, paths: null, tool: toolOf("uv run mypy app"), command: prints("a.py:2: error: bad  [return-value]") });
  assert.deepEqual(Object.keys(baselineOf(dir)).sort(), ["mypy::a.py::return-value", "ruff::a.py::S101"]);
});

// Found in a real install (2026-12-13): each check rewrote the file in another key order, so git showed a change
// that was not one.
test("a_check_that_changes_no_count_leaves_the_file_as_it_was", () => {
  const dir = root();
  run({ mode: "init", root: dir, paths: null, tool: "ruff", command: prints("b.py:1:1: S101 x", "a.py:1:1: S101 x") });
  run({ mode: "init", root: dir, paths: null, tool: "mypy", command: prints("a.py:2: error: bad  [return-value]") });
  const file = join(dir, ".claude/guardrails-baseline.json");
  const before = readFileSync(file, "utf8");
  assert.deepEqual(Object.keys(baselineOf(dir)), [...Object.keys(baselineOf(dir))].sort());
  run({ mode: "check", root: dir, paths: null, tool: "ruff", command: prints("a.py:1:1: S101 x", "b.py:1:1: S101 x") });
  run({ mode: "check", root: dir, paths: null, tool: "mypy", command: prints("a.py:2: error: bad  [return-value]") });
  assert.equal(readFileSync(file, "utf8"), before);
});
