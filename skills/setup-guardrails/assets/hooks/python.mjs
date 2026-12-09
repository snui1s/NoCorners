#!/usr/bin/env node
// Run a Python script with the first interpreter that really works, so one command runs on every machine.
// On Windows `python` is often the Microsoft Store alias, which exists on PATH but only prints "Python was not found".
// Usage: node python.mjs <script.py | -c code> [args...]   (set PYTHON to choose the interpreter, such as a venv's)
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** Interpreters to try, in order: $PYTHON, then the usual names. */
export function candidates(env, platform) {
  const list = env.PYTHON ? [[env.PYTHON]] : [];
  list.push(["python3"], ["python"]);
  if (platform === "win32") list.push(["py", "-3"]);
  return list;
}

function runs([program, ...prefix]) {
  const probe = spawnSync(program, [...prefix, "-c", "import sys"], { stdio: "ignore", windowsHide: true });
  return probe.status === 0;
}

/** The first candidate that runs, or null. */
export function findPython(list, works = runs) {
  return list.find((command) => works(command)) ?? null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const python = findPython(candidates(process.env, process.platform));
  if (python === null) {
    console.error("No working Python found (tried $PYTHON, python3, python and, on Windows, py -3). Install Python 3 or set PYTHON to its path.");
    process.exit(127);
  }
  const [program, ...prefix] = python;
  const run = spawnSync(program, [...prefix, ...process.argv.slice(2)], { stdio: "inherit", windowsHide: true });
  process.exit(run.status ?? 1);
}
