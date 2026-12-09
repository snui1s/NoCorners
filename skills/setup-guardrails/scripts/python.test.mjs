import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { candidates, findPython } from "../assets/hooks/python.mjs";

const launcher = resolve(dirname(fileURLToPath(import.meta.url)), "../assets/hooks/python.mjs");

test("the_python_variable_comes_first_then_the_usual_names", () => {
  assert.deepEqual(candidates({ PYTHON: "C:/tools/py 3/python.exe" }, "win32"), [["C:/tools/py 3/python.exe"], ["python3"], ["python"], ["py", "-3"]]);
  assert.deepEqual(candidates({}, "linux"), [["python3"], ["python"]]);
});

test("the_first_interpreter_that_runs_wins_and_one_that_only_pretends_is_skipped", () => {
  // On Windows `python` may be the Store alias: it exists but fails when run.
  const works = (command) => command.join(" ") === "py -3";
  assert.deepEqual(findPython([["python3"], ["python"], ["py", "-3"]], works), ["py", "-3"]);
  assert.equal(findPython([["python3"], ["python"]], () => false), null);
});

const run = (args, env = {}) => spawnSync(process.execPath, [launcher, ...args], { encoding: "utf8", env: { ...process.env, ...env } });

test("the_launcher_runs_python_with_the_arguments_and_returns_its_exit_code", () => {
  const ok = run(["-c", "print(6 * 7)"]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stdout.trim(), "42");
  assert.equal(run(["-c", "import sys; sys.exit(3)"]).status, 3);
});

test("without_any_interpreter_the_launcher_says_what_to_install", () => {
  const none = run(["-c", "print(1)"], { PYTHON: "definitely-not-python-xyz", PATH: "", Path: "" });
  assert.notEqual(none.status, 0);
  assert.match(none.stderr, /No working Python found/);
  assert.match(none.stderr, /PYTHON/);
});
