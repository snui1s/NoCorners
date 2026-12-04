// Run fixture tools with the eval cache on PATH, no caches left behind, and a timeout that kills the whole tree.
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { cacheEnv } from "../setup.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const EMPTY_OXLINT_CONFIG = join(here, "..", "empty-oxlintrc.json");
const WRAPPER = join(here, "run-with-timeout.mjs");

// A check that has not finished in this time is treated as hung: the run reports it instead of waiting forever.
const DEFAULT_TIMEOUT_MS = 180_000;

function wrapped(cwd, wrapperArgs, { timeoutMs = DEFAULT_TIMEOUT_MS, env = {} } = {}) {
  const fullEnv = { ...cacheEnv(), PYTHONDONTWRITEBYTECODE: "1", MYPY_CACHE_DIR: join(tmpdir(), "nocorners-eval-mypy"), ...env };
  const run = spawnSync(process.execPath, [WRAPPER, String(timeoutMs), ...wrapperArgs], { cwd, encoding: "utf8", env: fullEnv, stdio: ["ignore", "pipe", "pipe"], windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
  return { status: run.status ?? 1, output: `${run.stdout ?? ""}${run.stderr ?? ""}`, stdout: run.stdout ?? "", stderr: run.stderr ?? "" };
}

/** Run `command` through a shell in `cwd`. Returns the exit status and the combined output. */
export function runIn(cwd, command, options = {}) {
  return wrapped(cwd, [command], options);
}

/** Run a program with its arguments as given, no shell, and the same timeout and tree kill. */
export function runArgv(cwd, [program, ...args], options = {}) {
  return wrapped(cwd, ["--exec", program, ...args], options);
}

const TIMED_OUT = 124;

/**
 * Run `command` in a package folder (`api` or `web`) of a scratch project. Its mypy cache stays inside the project.
 * A check that times out is run once more: pytest has hung intermittently on Windows when many suites run at once
 * (cause not found; it never hung in 25 runs on its own), and one hang must not decide a run's score.
 */
export function tool(dir, folder, command, options = {}) {
  const settings = { ...options, env: { MYPY_CACHE_DIR: join(dir, ".mypy_cache"), ...options.env } };
  const first = runIn(join(dir, folder), command, settings);
  if (first.status !== TIMED_OUT) return first;
  const second = runIn(join(dir, folder), command, settings);
  return { ...second, output: `${first.output.trim()}; retried once\n${second.output}` };
}
