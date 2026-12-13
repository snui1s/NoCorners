import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { outsideTheTask, runChecks } from "../assets/hooks/run-checks.mjs";

function project(config) {
  const root = mkdtempSync(join(tmpdir(), "hook-"));
  mkdirSync(join(root, ".claude"), { recursive: true });
  writeFileSync(join(root, ".claude/guardrails.json"), JSON.stringify(config));
  return root;
}

test("full_check_passes_when_command_succeeds", () => {
  const root = project({ fullCheck: "node -e \"process.exit(0)\"" });
  assert.equal(runChecks({ mode: "full", root, stdin: "" }).code, 0);
});

test("full_check_blocks_with_exit_2_and_output_on_failure", () => {
  const root = project({ fullCheck: "node -e \"console.log('lint failed here');process.exit(1)\"" });
  const result = runChecks({ mode: "full", root, stdin: "" });
  assert.equal(result.code, 2);
  assert.match(result.message, /lint failed here/);
});

test("missing_tool_gives_install_hint_instead_of_hanging", () => {
  const root = project({ fullCheck: "definitely-not-a-real-tool-xyz --check" });
  const result = runChecks({ mode: "full", root, stdin: "" });
  assert.equal(result.code, 2);
  assert.match(result.message, /not installed|not found|install/i);
});

const stopIn = (session, active) => JSON.stringify({ session_id: session, stop_hook_active: active });

test("stop_hook_blocks_up_to_three_times_in_a_row_then_reports_without_blocking", () => {
  const root = project({ fullCheck: "node -e \"process.exit(1)\"" });
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", false) }).code, 2);
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", true) }).code, 2);
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", true) }).code, 2);
  const fourth = runChecks({ mode: "full", root, stdin: stopIn("s", true) });
  assert.equal(fourth.code, 0);
  assert.match(fourth.message, /3 times/);
});

test("stop_hook_count_starts_again_on_a_new_turn", () => {
  const root = project({ fullCheck: "node -e \"process.exit(1)\"" });
  for (const active of [false, true, true, true]) runChecks({ mode: "full", root, stdin: stopIn("s", active) });
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", false) }).code, 2);
});

test("stop_hook_count_starts_again_after_a_pass", () => {
  const root = project({ fullCheck: "node -e \"process.exit(require('fs').existsSync('pass') ? 0 : 1)\"" });
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", false) }).code, 2);
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", true) }).code, 2);
  writeFileSync(join(root, "pass"), "");
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", true) }).code, 0);
  rmSync(join(root, "pass"));
  for (const expected of [2, 2, 2]) assert.equal(runChecks({ mode: "full", root, stdin: stopIn("s", true) }).code, expected);
});

test("stop_hook_counts_each_session_on_its_own", () => {
  const root = project({ fullCheck: "node -e \"process.exit(1)\"" });
  for (const active of [false, true, true, true]) runChecks({ mode: "full", root, stdin: stopIn("a", active) });
  assert.equal(runChecks({ mode: "full", root, stdin: stopIn("b", true) }).code, 2);
});

test("long_check_output_is_cut_to_the_first_lines_with_a_count_of_the_rest", () => {
  const root = project({ fullCheck: "node -e \"for (let i = 1; i <= 50; i++) console.log('a.py:' + i + ':1: S101 x'); process.exit(1)\"" });
  const result = runChecks({ mode: "full", root, stdin: "" });
  assert.match(result.message, /a\.py:20:1/);
  assert.doesNotMatch(result.message, /a\.py:21:1/);
  assert.match(result.message, /30 more lines/);
});

test("fast_check_runs_command_for_edited_file_extension", () => {
  const root = project({ fast: { py: "node -e \"console.log('checked {files}')\"" } });
  const result = runChecks({ mode: "fast", root, stdin: JSON.stringify({ tool_input: { file_path: join(root, "a.py") } }) });
  assert.equal(result.code, 0);
});

test("fast_check_fails_for_edited_file_when_command_fails", () => {
  const root = project({ fast: { py: "node -e \"process.exit(1)\"" } });
  const result = runChecks({ mode: "fast", root, stdin: JSON.stringify({ tool_input: { file_path: join(root, "a.py") } }) });
  assert.equal(result.code, 2);
});

test("fast_check_ignores_files_with_no_configured_command", () => {
  const root = project({ fast: { py: "node -e \"process.exit(1)\"" } });
  const result = runChecks({ mode: "fast", root, stdin: JSON.stringify({ tool_input: { file_path: join(root, "notes.md") } }) });
  assert.equal(result.code, 0);
});

test("missing_config_explains_what_to_create", () => {
  const root = mkdtempSync(join(tmpdir(), "hook-"));
  const result = runChecks({ mode: "full", root, stdin: "" });
  assert.equal(result.code, 2);
  assert.match(result.message, /guardrails\.json/);
});

test("fast_check_replaces_every_files_placeholder", () => {
  const rejectLiteral = "node -e \"process.exit(process.argv.some((a) => a.includes('{' + 'files}')) ? 1 : 0)\" {files}";
  const root = project({ fast: { ts: `${rejectLiteral} && ${rejectLiteral}` } });
  const result = runChecks({ mode: "fast", root, stdin: JSON.stringify({ tool_input: { file_path: join(root, "a.ts") } }) });
  assert.equal(result.code, 0, result.message);
});

test("stop_hook_that_stops_blocking_still_reports_the_failure", () => {
  const root = project({ fullCheck: "node -e \"console.log('still failing');process.exit(1)\"" });
  for (const active of [false, true, true]) runChecks({ mode: "full", root, stdin: stopIn("s", active) });
  const result = runChecks({ mode: "full", root, stdin: stopIn("s", true) });
  assert.equal(result.code, 0);
  assert.match(result.message, /still failing/);
});

const events = (root) => {
  const path = join(root, ".claude/.guardrails-state/stats.jsonl");
  return existsSync(path) ? readFileSync(path, "utf8").trim().split("\n").map((line) => JSON.parse(line)) : [];
};

test("each_block_is_recorded_with_the_rules_that_caused_it", () => {
  const root = project({ fast: { py: "node -e \"console.log('a.py:3:1: S101 assert'); console.log('a.py:9:1: B008 call'); process.exit(1)\"" } });
  runChecks({ mode: "fast", root, stdin: JSON.stringify({ session_id: "s1", tool_input: { file_path: join(root, "a.py") } }) });
  const [event] = events(root);
  assert.equal(event.session, "s1");
  assert.equal(event.hook, "fast");
  assert.equal(event.outcome, "blocked");
  assert.deepEqual(event.rules.sort(), ["B008", "S101"]);
});

test("a_stop_hook_that_gives_up_is_recorded_as_released_and_a_pass_records_nothing", () => {
  const root = project({ fullCheck: "node -e \"console.log('x.ts:1:1: no good [Error/eslint(no-x)]'); process.exit(1)\"" });
  for (const active of [false, true, true, true]) runChecks({ mode: "full", root, stdin: stopIn("s", active) });
  assert.deepEqual(events(root).map((e) => e.outcome), ["blocked", "blocked", "blocked", "released"]);
  assert.deepEqual(events(root)[0].rules, ["eslint(no-x)"]);

  const clean = project({ fullCheck: "node -e \"process.exit(0)\"" });
  runChecks({ mode: "full", root: clean, stdin: stopIn("s", false) });
  assert.deepEqual(events(clean), []);
});

test("output_without_violation_lines_is_recorded_under_the_command_name", () => {
  const root = project({ fullCheck: "node -e \"console.log('boom'); process.exit(1)\"" });
  runChecks({ mode: "full", root, stdin: stopIn("s", false) });
  assert.deepEqual(events(root)[0].rules, ["unparsed: node"]);
});

function gitProject(config) {
  const root = project(config);
  const git = (args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
  git(["init", "-q"]);
  git(["config", "user.email", "t@example.com"]);
  git(["config", "user.name", "t"]);
  writeFileSync(join(root, "a.py"), "x = 1\n");
  git(["add", "-A"]);
  git(["commit", "-qm", "init"]);
  return root;
}
const bashRun = JSON.stringify({ tool_name: "Bash", tool_input: { command: "sed -i s/1/2/ a.py" } });
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

test("fast_check_uses_the_notebook_path_of_a_notebook_edit", () => {
  const root = project({ fast: { ipynb: "node -e \"process.exit(1)\"" } });
  const stdin = JSON.stringify({ tool_name: "NotebookEdit", tool_input: { notebook_path: join(root, "n.ipynb") } });
  assert.equal(runChecks({ mode: "fast", root, stdin }).code, 2);
});

test("bash_command_triggers_the_check_on_files_it_changed", () => {
  const root = gitProject({ fast: { py: "node -e \"process.exit(1)\"" } });
  pause(30);
  writeFileSync(join(root, "a.py"), "x = 2\n");
  assert.equal(runChecks({ mode: "fast", root, stdin: bashRun }).code, 2);
});

test("bash_command_does_not_recheck_files_that_did_not_change_since_the_last_check", () => {
  const root = gitProject({ fast: { py: "node -e \"process.exit(1)\"" } });
  pause(30);
  writeFileSync(join(root, "a.py"), "x = 2\n");
  assert.equal(runChecks({ mode: "fast", root, stdin: bashRun }).code, 2);
  assert.equal(runChecks({ mode: "fast", root, stdin: bashRun }).code, 0);
});

test("bash_command_checks_new_untracked_files_and_ignores_unconfigured_extensions", () => {
  const root = gitProject({ fast: { py: "node -e \"process.exit(1)\"" } });
  pause(30);
  writeFileSync(join(root, "notes.md"), "hello\n");
  assert.equal(runChecks({ mode: "fast", root, stdin: bashRun }).code, 0);
  pause(30);
  writeFileSync(join(root, "new.py"), "y = 1\n");
  assert.equal(runChecks({ mode: "fast", root, stdin: bashRun }).code, 2);
});

test("bash_command_with_nothing_changed_passes", () => {
  const root = gitProject({ fast: { py: "node -e \"process.exit(1)\"" } });
  pause(30);
  assert.equal(runChecks({ mode: "fast", root, stdin: bashRun }).code, 0);
});

const bashIn = (session) => JSON.stringify({ session_id: session, tool_name: "Bash", tool_input: { command: "sed -i s/1/2/ a.py" } });

test("each_session_keeps_its_own_record_of_checked_files", () => {
  const root = gitProject({ fast: { py: "node -e \"process.exit(1)\"" } });
  pause(30);
  writeFileSync(join(root, "a.py"), "x = 2\n");
  assert.equal(runChecks({ mode: "fast", root, stdin: bashIn("session-a") }).code, 2);
  assert.equal(runChecks({ mode: "fast", root, stdin: bashIn("session-b") }).code, 2);
  assert.equal(runChecks({ mode: "fast", root, stdin: bashIn("session-a") }).code, 0);
});

test("the_state_is_written_without_leaving_temporary_files", () => {
  const root = gitProject({ fast: { py: "node -e \"process.exit(0)\"" } });
  pause(30);
  writeFileSync(join(root, "a.py"), "x = 2\n");
  runChecks({ mode: "fast", root, stdin: bashIn("s1") });
  const left = readdirSync(join(root, ".claude"), { recursive: true }).map(String);
  assert.ok(left.some((name) => name.includes("s1")), left.join(", "));
  assert.ok(!left.some((name) => name.endsWith(".tmp")), left.join(", "));
});

// Staying in scope: the stop hook names failing files this session has not edited, so they are not edited just to pass.
function scopeProject(output) {
  const root = project({ fullCheck: `node -e "console.log(${JSON.stringify(output).replaceAll('"', '\\"')}); process.exit(1)"`, fast: {} });
  mkdirSync(join(root, "app"), { recursive: true });
  writeFileSync(join(root, "app/billing.py"), "x = 1\n");
  writeFileSync(join(root, "app/profile.py"), "y = 1\n");
  return root;
}
const editIn = (root, session, path) => JSON.stringify({ session_id: session, tool_name: "Edit", tool_input: { file_path: join(root, path) } });

test("a_stop_block_names_failing_files_the_session_has_not_edited", () => {
  const root = scopeProject("app/billing.py:3:1: E501 line too long");
  const result = runChecks({ mode: "full", root, stdin: stopIn("s", false) });
  assert.equal(result.code, 2);
  assert.match(result.message, /not edited in this session/);
  assert.match(result.message, /app\/billing\.py/);
  assert.deepEqual(outsideTheTask(root, "s"), ["app/billing.py"]);
});

test("a_failing_file_the_session_edited_is_its_own_work", () => {
  const root = scopeProject("app/billing.py:3:1: E501 line too long");
  runChecks({ mode: "fast", root, stdin: editIn(root, "s", "app/billing.py") });
  const result = runChecks({ mode: "full", root, stdin: stopIn("s", false) });
  assert.equal(result.code, 2);
  assert.doesNotMatch(result.message, /not edited in this session/);
  assert.deepEqual(outsideTheTask(root, "s"), []);
});

test("files_named_without_a_line_number_count_too", () => {
  const root = scopeProject("app/profile.py has 3 query sites, 0 accepted in ROUTE_DEBT; no/such/file.py is ignored");
  runChecks({ mode: "full", root, stdin: stopIn("s", false) });
  assert.deepEqual(outsideTheTask(root, "s"), ["app/profile.py"]);
});

test("edits_are_remembered_per_session", () => {
  const root = scopeProject("app/billing.py:3:1: E501 line too long");
  runChecks({ mode: "fast", root, stdin: editIn(root, "a", "app/billing.py") });
  runChecks({ mode: "full", root, stdin: stopIn("b", false) });
  assert.deepEqual(outsideTheTask(root, "b"), ["app/billing.py"]);
});

test("a_passing_check_or_a_new_user_turn_clears_the_list", () => {
  const root = scopeProject("app/billing.py:3:1: E501 line too long");
  runChecks({ mode: "full", root, stdin: stopIn("s", false) });
  assert.equal(runChecks({ mode: "turn", root, stdin: JSON.stringify({ session_id: "s" }) }).code, 0);
  assert.deepEqual(outsideTheTask(root, "s"), []);

  const passing = project({ fullCheck: "node -e \"process.exit(require('fs').existsSync('pass') ? 0 : 1)\"" });
  writeFileSync(join(passing, "a.py"), "");
  writeFileSync(join(passing, ".claude/guardrails.json"), JSON.stringify({ fullCheck: "node -e \"console.log('a.py:1:1: E1 x'); process.exit(require('fs').existsSync('pass') ? 0 : 1)\"" }));
  runChecks({ mode: "full", root: passing, stdin: stopIn("s", false) });
  assert.deepEqual(outsideTheTask(passing, "s"), ["a.py"]);
  writeFileSync(join(passing, "pass"), "");
  runChecks({ mode: "full", root: passing, stdin: stopIn("s", true) });
  assert.deepEqual(outsideTheTask(passing, "s"), []);
});

test("a_bash_command_that_changed_a_file_counts_as_editing_it", () => {
  const root = gitProject({ fullCheck: "node -e \"console.log('a.py:1:1: E1 x'); process.exit(1)\"" });
  pause(30);
  writeFileSync(join(root, "a.py"), "x = 2\n");
  runChecks({ mode: "fast", root, stdin: JSON.stringify({ session_id: "s", tool_name: "Bash", tool_input: { command: "sed -i s/1/2/ a.py" } }) });
  runChecks({ mode: "full", root, stdin: stopIn("s", false) });
  assert.deepEqual(outsideTheTask(root, "s"), []);
});

test("a_fast_entry_can_send_each_folder_its_own_files", () => {
  // Two frontends each lint with their own config; one run over both folders mixes their plugin copies.
  // basename, not split('/'): on Windows the hook passes backslash paths.
  const echo = (folder) => `node -e "console.log('${folder}:' + process.argv.slice(1).map((f) => require('path').basename(f)).join(','))" {files}`;
  const root = project({ fast: { tsx: { web: `${echo("web")} && node -e "process.exit(0)"`, admin: `${echo("admin")} && node -e "process.exit(1)"` } } });
  const edit = (path) => JSON.stringify({ tool_input: { file_path: join(root, path) } });
  assert.equal(runChecks({ mode: "fast", root, stdin: edit("web/src/App.tsx") }).code, 0);
  const admin = runChecks({ mode: "fast", root, stdin: edit("admin/src/app/page.tsx") });
  assert.equal(admin.code, 2);
  assert.match(admin.message, /admin:page\.tsx/);
  assert.equal(runChecks({ mode: "fast", root, stdin: edit("other/x.tsx") }).code, 0);
});
