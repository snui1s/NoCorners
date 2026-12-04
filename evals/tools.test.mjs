import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { runArgv, tool } from "./lib/tools.mjs";

/** Command lines of running processes that contain `marker`. */
function processesWith(marker) {
  const list =
    process.platform === "win32"
      ? spawnSync("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { $_.CommandLine }"], { encoding: "utf8" }).stdout
      : spawnSync("ps", ["-eo", "args"], { encoding: "utf8" }).stdout;
  return list.split(/\r?\n/).filter((line) => line.includes(marker) && !line.includes("Get-CimInstance"));
}

test("a_tool_that_hangs_is_stopped_with_its_children_and_reported", () => {
  const dir = mkdtempSync(join(tmpdir(), "eval tool "));
  mkdirSync(join(dir, "api"));
  const marker = `hang-${process.pid}-${Date.now()}`;
  const started = Date.now();
  const result = tool(dir, "api", `node -e "setTimeout(() => {}, 60000)" ${marker}`, { timeoutMs: 1500 });
  assert.ok(Date.now() - started < 20000);
  assert.notEqual(result.status, 0);
  assert.match(result.output, /timed out after 1\.5s/);
  assert.deepEqual(processesWith(marker), []);
});

test("a_program_run_without_a_shell_is_stopped_with_its_children_when_it_hangs", () => {
  const marker = `argv-hang-${process.pid}-${Date.now()}`;
  const child = `require("child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)", "${marker}"], { stdio: "inherit" }); setTimeout(() => {}, 60000);`;
  const started = Date.now();
  const result = runArgv(tmpdir(), [process.execPath, "-e", child, marker], { timeoutMs: 1500 });
  assert.ok(Date.now() - started < 20000);
  assert.notEqual(result.status, 0);
  assert.match(result.output, /timed out after 1\.5s/);
  assert.deepEqual(processesWith(marker), []);
});

test("a_program_run_without_a_shell_keeps_arguments_with_spaces_and_quotes", () => {
  const result = runArgv(tmpdir(), [process.execPath, "-e", "console.log(JSON.stringify(process.argv.slice(1)))", 'two words', 'say "hi" (x)']);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.output.trim()), ["two words", 'say "hi" (x)']);
});

test("a_tool_in_a_scratch_project_keeps_its_mypy_cache_inside_the_project", () => {
  const dir = mkdtempSync(join(tmpdir(), "eval tool "));
  mkdirSync(join(dir, "api"));
  const result = tool(dir, "api", 'node -e "console.log(process.env.MYPY_CACHE_DIR)"');
  assert.equal(result.output.trim(), join(dir, ".mypy_cache"));
});

test("a_tool_that_hangs_once_is_retried_and_the_retry_is_noted", () => {
  const dir = mkdtempSync(join(tmpdir(), "eval tool "));
  mkdirSync(join(dir, "api"));
  // Hangs on the first call (it leaves a marker), finishes on the second.
  const script = 'const fs = require("fs"); if (fs.existsSync("tried")) process.exit(0); fs.writeFileSync("tried", ""); setTimeout(() => {}, 60000);';
  const result = tool(dir, "api", `node -e "${script.replaceAll('"', '\\"')}"`, { timeoutMs: 1500 });
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /timed out after 1\.5s; retried once/);
});

test("a_quick_tool_returns_its_status_and_output", () => {
  const dir = mkdtempSync(join(tmpdir(), "eval tool "));
  mkdirSync(join(dir, "api"));
  const result = tool(dir, "api", 'node -e "console.log(42); process.exit(3)"');
  assert.equal(result.status, 3);
  assert.match(result.output, /42/);
});
