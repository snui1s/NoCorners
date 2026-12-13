import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { test } from "node:test";

import { install, isInstallable } from "./install.mjs";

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
  const root = project({ "pyproject.toml": "[project]\nname='x'\n" });
  const result = install(root);
  assert.ok(existsSync(join(root, "tools/guardrails/python/check_suppressions.py")));
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/run-checks.mjs")));
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/settings.example.json")));
  assert.equal(result.ok, true);
});

test("keeps_existing_hooks_and_installs_next_to_them", () => {
  const root = project({ "pyproject.toml": "[project]\n", ".claude/hooks/mine.sh": "echo mine" });
  const result = install(root);
  assert.equal(result.ok, true);
  assert.equal(readFileSync(join(root, ".claude/hooks/mine.sh"), "utf8"), "echo mine");
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/run-checks.mjs")));
});

test("leaves_an_existing_destination_untouched_and_installs_the_rest", () => {
  const root = project({ "pyproject.toml": "[project]\n", "tools/guardrails/python/keep.txt": "mine" });
  const result = install(root);
  assert.equal(result.ok, true);
  assert.equal(readFileSync(join(root, "tools/guardrails/python/keep.txt"), "utf8"), "mine");
  assert.equal(existsSync(join(root, "tools/guardrails/python/check_suppressions.py")), false);
  assert.ok(result.skipped.some((line) => line.includes("tools/guardrails/python") && line.includes("exists")));
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/run-checks.mjs")));
});

test("second_run_refuses_cleanly", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  assert.equal(install(root).ok, true);
  const second = install(root);
  assert.equal(second.ok, false);
  assert.match(second.message, /Nothing installed/);
});

test("adds_the_frontend_later_without_touching_the_first_install", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  install(root);
  writeFileSync(join(root, "package.json"), "{}");
  const result = install(root);
  assert.equal(result.ok, true);
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop-react/index.ts")));
  assert.ok(existsSync(join(root, "tools/guardrails/typescript/check-suppressions.mjs")));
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
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/run-checks.mjs")));
});

test("copies_react_plugin_when_package_json_present", () => {
  const root = project({ "package.json": "{}" });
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

test("does_not_install_the_checkers_own_test_file_into_the_project", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  install(root);
  assert.equal(existsSync(join(root, "tools/guardrails/python/test_check_suppressions.py")), false);
});

test("copies_the_anti_slop_plugin_with_its_rules_when_package_json_present", () => {
  const root = project({ "package.json": "{}" });
  const result = install(root);
  assert.equal(result.ok, true);
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop/index.ts")));
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop/rules/require-safety-comment-for-type-assertion.ts")));
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop/vendor/eslint-stylistic/LICENSE")));
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop/UPSTREAM.md")));
});

test("does_not_copy_anti_slop_without_package_json", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  install(root);
  assert.equal(existsSync(join(root, "tools/oxlint/anti-slop")), false);
});

test("installs_the_ci_workflow_and_the_hook_scripts_it_runs", () => {
  const root = project({ "pyproject.toml": "[project]\n" });
  install(root);
  assert.ok(existsSync(join(root, ".github/workflows/guardrails.yml")));
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/ci-check.mjs")));
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/protect.mjs")));
  assert.match(readFileSync(join(root, ".github/workflows/guardrails.yml"), "utf8"), /ci-check\.mjs/);
});

test("keeps_an_existing_guardrails_workflow", () => {
  const root = project({ "pyproject.toml": "[project]\n", ".github/workflows/guardrails.yml": "mine" });
  const result = install(root);
  assert.equal(readFileSync(join(root, ".github/workflows/guardrails.yml"), "utf8"), "mine");
  assert.ok(result.skipped.some((line) => line.includes("guardrails.yml") && line.includes("exists")));
});

test("installs_the_corrections_log_template_and_keeps_an_existing_one", () => {
  const fresh = project({ "pyproject.toml": "[project]\n" });
  install(fresh);
  assert.match(readFileSync(join(fresh, "docs/corrections.md"), "utf8"), /Corrections/);

  const existing = project({ "pyproject.toml": "[project]\n", "docs/corrections.md": "mine" });
  install(existing);
  assert.equal(readFileSync(join(existing, "docs/corrections.md"), "utf8"), "mine");
});

test("local_caches_and_the_checkers_own_tests_are_never_installed", () => {
  for (const name of [".ruff_cache", ".mypy_cache", ".pytest_cache", "__pycache__", "node_modules", "test_check_suppressions.py", "test_structure_template.py"]) {
    assert.equal(isInstallable(join("assets", "python", name)), false, name);
  }
  assert.equal(isInstallable(join("assets", "python", "check_suppressions.py")), true);
});

test("monorepo_puts_each_part_next_to_the_package_that_owns_it", () => {
  const root = project({ "apps/web/package.json": "{}", "apps/api/pyproject.toml": "[project]\n" });
  const result = install(root);
  assert.equal(result.ok, true);
  assert.deepEqual(result.layout, { web: "apps/web", api: "apps/api" });
  assert.ok(existsSync(join(root, "apps/web/tools/oxlint/anti-slop/index.ts")));
  assert.ok(existsSync(join(root, "apps/web/tools/oxlint/anti-slop-react/index.ts")));
  assert.ok(existsSync(join(root, "apps/web/tools/guardrails/typescript/check-suppressions.mjs")));
  assert.ok(existsSync(join(root, "apps/api/tools/guardrails/python/check_suppressions.py")));
  assert.ok(existsSync(join(root, ".claude/hooks/guardrails/run-checks.mjs")));
  assert.ok(existsSync(join(root, ".github/workflows/guardrails.yml")));
  assert.equal(existsSync(join(root, "tools/oxlint")), false);
});

test("a_package_json_at_the_root_wins_over_nested_ones", () => {
  const root = project({ "package.json": "{}", "apps/web/package.json": "{}" });
  assert.equal(install(root).layout.web, ".");
  assert.ok(existsSync(join(root, "tools/oxlint/anti-slop/index.ts")));
});

test("several_nested_packages_without_a_root_one_install_at_the_root_and_say_so", () => {
  const root = project({ "apps/a/package.json": "{}", "apps/b/package.json": "{}" });
  const result = install(root);
  assert.equal(result.layout.web, ".");
  assert.ok(result.skipped.some((line) => line.includes("apps/a") && line.includes("apps/b") && line.includes("--web")));
});

test("explicit_package_folders_override_detection", () => {
  const root = project({ "apps/a/package.json": "{}", "apps/b/package.json": "{}", "services/api/pyproject.toml": "[project]\n" });
  const result = install(root, { web: "apps/b", api: "services/api" });
  assert.deepEqual(result.layout, { web: "apps/b", api: "services/api" });
  assert.ok(existsSync(join(root, "apps/b/tools/oxlint/anti-slop/index.ts")));
  assert.ok(existsSync(join(root, "services/api/tools/guardrails/python/check_suppressions.py")));
});

test("the_command_line_accepts_web_and_api_flags", () => {
  const root = project({ "apps/a/package.json": "{}", "apps/b/package.json": "{}" });
  const script = fileURLToPath(new URL("./install.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [script, root, "--web", "apps/a"], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.ok(existsSync(join(root, "apps/a/tools/oxlint/anti-slop/index.ts")));
});

const NEXT_TSCONFIG = JSON.stringify({ compilerOptions: { strict: true }, include: ["next-env.d.ts", "**/*.ts", "**/*.tsx"], exclude: ["node_modules"] });

test("warns_when_the_tsconfig_would_type_check_the_copied_tools", () => {
  const root = project({ "package.json": "{}", "tsconfig.json": NEXT_TSCONFIG });
  const result = install(root);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /tsconfig\.json/);
  assert.match(result.warnings[0], /add "tools\/oxlint" and "tools\/guardrails" to its "exclude"/);
});

test("no_tsconfig_warning_when_it_reaches_only_src_or_excludes_the_tools", () => {
  const onlySrc = project({ "package.json": "{}", "tsconfig.json": JSON.stringify({ include: ["src"] }) });
  assert.deepEqual(install(onlySrc).warnings, []);
  const excluded = JSON.stringify({ include: ["**/*.ts"], exclude: ["node_modules", "tools/oxlint", "tools/guardrails"] });
  assert.deepEqual(install(project({ "package.json": "{}", "tsconfig.json": excluded })).warnings, []);
  assert.deepEqual(install(project({ "pyproject.toml": "[project]\nname='x'\n" })).warnings, []);
  // Vite's root tsconfig lists no files and only points at its project references.
  const references = JSON.stringify({ files: [], references: [{ path: "./tsconfig.app.json" }] });
  assert.deepEqual(install(project({ "package.json": "{}", "tsconfig.json": references })).warnings, []);
});

test("reads_a_tsconfig_with_comments_and_trailing_commas", () => {
  // tsconfig files are JSON with comments; "@/*" in paths must not be taken for a comment.
  const jsonc = `{
  // compiler settings
  "compilerOptions": { "paths": { "@/*": ["./src/*"] }, },
  /* every folder */
  "include": ["**/*.ts", "**/*.tsx",],
}`;
  const warnings = install(project({ "package.json": "{}", "tsconfig.json": jsonc })).warnings;
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /add "tools\/oxlint" and "tools\/guardrails" to its "exclude"/);
});

test("follows_a_relative_extends_for_include_and_exclude", () => {
  const extending = JSON.stringify({ extends: "./tsconfig.base.json" });
  const wide = project({ "package.json": "{}", "tsconfig.json": extending, "tsconfig.base.json": JSON.stringify({ include: ["**/*"] }) });
  assert.equal(install(wide).warnings.length, 1);
  const narrow = project({ "package.json": "{}", "tsconfig.json": extending, "tsconfig.base.json": JSON.stringify({ include: ["src"] }) });
  assert.deepEqual(install(narrow).warnings, []);
});

test("says_so_when_it_cannot_tell_what_the_tsconfig_includes", () => {
  const fromPackage = project({ "package.json": "{}", "tsconfig.json": JSON.stringify({ extends: "@tsconfig/next/tsconfig.json" }) });
  assert.match(install(fromPackage).warnings[0], /could not tell/);
  const broken = project({ "package.json": "{}", "tsconfig.json": "{ not json" });
  assert.match(install(broken).warnings[0], /could not read/);
});
