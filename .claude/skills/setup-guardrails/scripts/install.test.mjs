import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { install } from "./install.mjs";

function project(files) {
  const root = mkdtempSync(join(tmpdir(), "guardrails-"));
  for (const [path, content] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, content);
  }
  return root;
}

test("copies_python_and_hook_assets", () => {
  const root = project({ "apps/api/pyproject.toml": "[project]\nname='x'\n" });
  const result = install(root);
  assert.ok(existsSync(join(root, "tools/guardrails/python/check_suppressions.py")));
  assert.ok(existsSync(join(root, ".claude/hooks/run-checks.mjs")));
  assert.ok(existsSync(join(root, ".claude/hooks/settings.example.json")));
  assert.equal(result.ok, true);
});

test("refuses_when_destination_exists_and_changes_nothing", () => {
  const root = project({ "pyproject.toml": "[project]\n", "tools/guardrails/python/keep.txt": "mine" });
  const result = install(root);
  assert.equal(result.ok, false);
  assert.match(result.message, /Refusing to overwrite/);
  assert.equal(existsSync(join(root, ".claude/hooks/run-checks.mjs")), false);
});

test("reports_skipped_frontend_when_no_package_json", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  const result = install(root);
  assert.ok(result.skipped.some((line) => line.includes("frontend") && line.includes("package.json")));
});

test("reports_skipped_python_when_no_pyproject", () => {
  const root = project({ "package.json": "{}" });
  const result = install(root);
  assert.ok(result.skipped.some((line) => line.includes("python") && line.includes("pyproject.toml")));
  assert.equal(existsSync(join(root, "tools/guardrails/python")), false);
});

test("works_without_makefile", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  const result = install(root);
  assert.equal(result.ok, true);
  assert.ok(existsSync(join(root, ".claude/hooks/run-checks.mjs")));
});

test("second_run_refuses_cleanly", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  assert.equal(install(root).ok, true);
  const second = install(root);
  assert.equal(second.ok, false);
});

test("copies_react_plugin_when_package_json_present", () => {
  const root = project({ "apps/web/package.json": "{}" });
  const result = install(root);
  assert.equal(result.ok, true);
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop-react/index.ts")));
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop-react/rules/no-fetch-in-effect.ts")));
  assert.ok(!result.skipped.some((line) => line.includes("frontend")));
});

test("does_not_copy_react_plugin_without_package_json", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  install(root);
  assert.equal(existsSync(join(root, "tools/oxlint/anti-slop-react")), false);
});

test("copies_typescript_suppression_checker_when_package_json_present", () => {
  const root = project({ "package.json": "{}" });
  install(root);
  assert.ok(existsSync(join(root, "tools/guardrails/typescript/check-suppressions.mjs")));
});
