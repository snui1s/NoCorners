#!/usr/bin/env node
// Install the fixture's tools once: a Python venv in evals/.cache/venv and Node packages in evals/node_modules.
// Python comes from $PYTHON, else `py -3` on Windows, else `python3`.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const windows = process.platform === "win32";

export const FIXTURE = join(here, "fixture");
export const CACHE = join(here, ".cache");
export const NODE_MODULES = join(here, "node_modules");
const VENV = join(CACHE, "venv");
const PYTHON_PACKAGES = ["fastapi", "sqlalchemy", "httpx", "pytest", "ruff", "mypy"];

export function venvBin() {
  return join(VENV, windows ? "Scripts" : "bin");
}

/** The current environment with the venv and node_modules/.bin first on PATH. */
export function cacheEnv() {
  const key = Object.keys(process.env).find((name) => name.toUpperCase() === "PATH") ?? "PATH";
  return { ...process.env, [key]: [venvBin(), join(NODE_MODULES, ".bin"), process.env[key] ?? ""].join(delimiter), VIRTUAL_ENV: VENV };
}

export function cacheReady() {
  return existsSync(join(venvBin(), windows ? "python.exe" : "python")) && existsSync(join(NODE_MODULES, ".bin", windows ? "tsc.cmd" : "tsc"));
}

export function setup() {
  const python = process.env.PYTHON ?? (windows ? "py -3" : "python3");
  if (!existsSync(venvBin())) execSync(`${python} -m venv "${VENV}"`, { stdio: "inherit" });
  execSync(`"${join(venvBin(), "python")}" -m pip install -q ${PYTHON_PACKAGES.join(" ")}`, { stdio: "inherit" });
  execSync("npm install --no-audit --no-fund --no-package-lock", { cwd: here, stdio: "inherit" });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  setup();
  console.log(cacheReady() ? "Eval tools ready." : "Setup finished but tools are missing; check the output above.");
}
