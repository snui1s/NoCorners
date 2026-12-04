import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { evaluate, protectedChanges } from "../assets/hooks/ci-check.mjs";

function repo() {
  const root = mkdtempSync(join(tmpdir(), "ci-"));
  const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  const write = (path, content) => {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  write("pyproject.toml", '[project]\ndependencies = ["a"]\n\n[tool.ruff.lint]\nselect = ["E", "S"]\n');
  write("src/app.py", "x = 1\n");
  git("add", "-A");
  git("commit", "-qm", "base");
  git("checkout", "-qb", "feature");
  return { root, git, write };
}

const commit = ({ git }) => {
  git("add", "-A");
  git("commit", "-qm", "change");
};

test("a_pull_request_that_only_touches_source_has_no_protected_changes", () => {
  const r = repo();
  r.write("src/app.py", "x = 2\n");
  commit(r);
  assert.deepEqual(protectedChanges({ root: r.root, base: "main" }), []);
});

test("a_pull_request_that_edits_a_lint_plugin_or_the_hook_config_is_reported", () => {
  const r = repo();
  r.write("tools/oxlint/anti-slop/index.ts", "// changed\n");
  r.write(".claude/guardrails.json", "{}");
  commit(r);
  assert.deepEqual(protectedChanges({ root: r.root, base: "main" }).sort(), [".claude/guardrails.json", "tools/oxlint/anti-slop/index.ts"]);
});

test("pyproject_is_reported_only_when_its_ruff_or_mypy_sections_change", () => {
  const dependency = repo();
  dependency.write("pyproject.toml", '[project]\ndependencies = ["a", "b"]\n\n[tool.ruff.lint]\nselect = ["E", "S"]\n');
  commit(dependency);
  assert.deepEqual(protectedChanges({ root: dependency.root, base: "main" }), []);

  const loosened = repo();
  loosened.write("pyproject.toml", '[project]\ndependencies = ["a"]\n\n[tool.ruff.lint]\nselect = ["E"]\n');
  commit(loosened);
  assert.deepEqual(protectedChanges({ root: loosened.root, base: "main" }), ["pyproject.toml"]);
});

const baselineOf = (counts) => `${JSON.stringify({ version: 2, counts }, null, 2)}\n`;

function repoWithBaseline(counts) {
  const r = repo();
  r.git("checkout", "-q", "main");
  r.write(".claude/guardrails-baseline.json", baselineOf(counts));
  commit(r);
  r.git("checkout", "-q", "feature");
  r.git("merge", "-q", "main");
  return r;
}

test("a_baseline_whose_counts_only_went_down_is_not_reported", () => {
  const r = repoWithBaseline({ "ruff::a.py::S101": 3, "ruff::b.py::S101": 1 });
  r.write(".claude/guardrails-baseline.json", baselineOf({ "ruff::a.py::S101": 2 }));
  commit(r);
  assert.deepEqual(protectedChanges({ root: r.root, base: "main" }), []);
});

test("a_baseline_with_a_higher_count_or_a_new_entry_is_reported", () => {
  const raised = repoWithBaseline({ "ruff::a.py::S101": 3 });
  raised.write(".claude/guardrails-baseline.json", baselineOf({ "ruff::a.py::S101": 4 }));
  commit(raised);
  assert.deepEqual(protectedChanges({ root: raised.root, base: "main" }), [".claude/guardrails-baseline.json"]);

  const added = repoWithBaseline({ "ruff::a.py::S101": 3 });
  added.write(".claude/guardrails-baseline.json", baselineOf({ "ruff::a.py::S101": 3, "tsc::src/x.ts::TS2322": 1 }));
  commit(added);
  assert.deepEqual(protectedChanges({ root: added.root, base: "main" }), [".claude/guardrails-baseline.json"]);
});

test("a_pull_request_that_edits_a_tsconfig_is_reported", () => {
  const r = repo();
  r.write("apps/web/tsconfig.json", '{ "compilerOptions": { "strict": false } }\n');
  commit(r);
  assert.deepEqual(protectedChanges({ root: r.root, base: "main" }), ["apps/web/tsconfig.json"]);
});

test("the_check_fails_when_protected_files_changed_without_the_label", () => {
  const result = evaluate({ hits: ["ruff.toml"], labels: ["bug"] });
  assert.equal(result.code, 1);
  assert.match(result.message, /ruff\.toml/);
  assert.match(result.message, /guardrails-change/);
});

test("the_check_passes_with_the_label_or_with_no_protected_changes", () => {
  assert.equal(evaluate({ hits: ["ruff.toml"], labels: ["guardrails-change"] }).code, 0);
  assert.equal(evaluate({ hits: [], labels: [] }).code, 0);
});
