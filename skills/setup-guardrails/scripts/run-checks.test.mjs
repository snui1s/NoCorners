import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { runChecks } from "../assets/hooks/run-checks.mjs";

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

test("stop_hook_does_not_loop_when_already_active", () => {
  const root = project({ fullCheck: "node -e \"process.exit(1)\"" });
  const result = runChecks({ mode: "full", root, stdin: JSON.stringify({ stop_hook_active: true }) });
  assert.equal(result.code, 0);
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

test("stop_hook_already_active_still_runs_check_and_reports_without_blocking", () => {
  const root = project({ fullCheck: "node -e \"console.log('still failing');process.exit(1)\"" });
  const result = runChecks({ mode: "full", root, stdin: JSON.stringify({ stop_hook_active: true }) });
  assert.equal(result.code, 0);
  assert.match(result.message, /still failing/);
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
