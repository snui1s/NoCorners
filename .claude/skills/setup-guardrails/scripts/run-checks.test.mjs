import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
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
