import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// install.mjs copies NoCorners' own checkers into tools/guardrails and tools/oxlint. Found in a real install
// (2026-12-13): the checkers reported those files as the project's debt. They must skip them, and nothing else.
const assets = resolve(dirname(fileURLToPath(import.meta.url)), "../assets");

const BAD_TS = "export const x = value as any;\nexport const key = process.env.NEXT_PUBLIC_STRIPE_SECRET_KEY;\n";
const BAD_CSS = ".danger {\n  color: #ffffff;\n}\n";
const BAD_PY = "import os  # noqa\n";

function project(folder) {
  const root = mkdtempSync(join(tmpdir(), "own-tools-"));
  const dir = join(root, folder);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "a.ts"), BAD_TS);
  writeFileSync(join(dir, "a.css"), BAD_CSS);
  writeFileSync(join(dir, "a.py"), BAD_PY);
  return root;
}

const run = (script, root) => spawnSync(process.execPath, [join(assets, script), "."], { cwd: root, encoding: "utf8" });
const python = (root) =>
  spawnSync(process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3"), [join(assets, "python/check_suppressions.py"), "."], { cwd: root, encoding: "utf8" });

for (const folder of ["tools/guardrails/typescript", "web/tools/oxlint/anti-slop", "api/tools/guardrails/python"]) {
  test(`checkers_skip_their_own_install_folder_${folder.replaceAll("/", "_")}`, () => {
    const root = project(folder);
    for (const script of ["typescript/check-suppressions.mjs", "typescript/check-public-env.mjs", "typescript/check-css-colours.mjs"]) {
      const result = run(script, root);
      assert.equal(result.status, 0, `${script}: ${result.stdout}${result.stderr}`);
    }
    const py = python(root);
    assert.equal(py.status, 0, py.stdout + py.stderr);
  });
}

test("the_same_files_in_the_projects_own_code_are_still_reported", () => {
  const root = project("src/tools");
  for (const script of ["typescript/check-suppressions.mjs", "typescript/check-public-env.mjs", "typescript/check-css-colours.mjs"]) {
    assert.equal(run(script, root).status, 1, script);
  }
  assert.notEqual(python(root).status, 0);
});
