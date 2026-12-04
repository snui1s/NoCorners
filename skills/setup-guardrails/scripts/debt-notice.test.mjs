import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { notice } from "../assets/hooks/debt-notice.mjs";

function project(counts) {
  const root = mkdtempSync(join(tmpdir(), "debt-"));
  mkdirSync(join(root, ".claude"), { recursive: true });
  if (counts !== undefined) writeFileSync(join(root, ".claude/guardrails-baseline.json"), JSON.stringify({ version: 2, counts }));
  return root;
}

const read = (root, path, session = "s") => JSON.stringify({ session_id: session, tool_name: "Read", tool_input: { file_path: join(root, path) } });

const debt = {
  "ruff::app/old_routes.py::S101": 1,
  "ruff::app/old_routes.py::B008": 5,
  "mypy::app/old_routes.py::no-untyped-def": 3,
  "oxlint::web/legacy.tsx::anti-slop-react/no-fetch-in-effect": 2,
};

test("reading_a_file_with_known_debt_warns_with_the_count_and_the_main_rules", () => {
  const root = project(debt);
  const message = notice({ root, stdin: read(root, "app/old_routes.py") });
  assert.match(message, /app\/old_routes\.py/);
  assert.match(message, /9 violations/);
  assert.match(message, /B008 \(5\), no-untyped-def \(3\), S101 \(1\)/);
  assert.match(message, /do not copy/i);
});

test("a_file_without_debt_gets_no_warning", () => {
  const root = project(debt);
  assert.equal(notice({ root, stdin: read(root, "app/new_routes.py") }), "");
});

test("the_warning_is_given_once_per_file_per_session", () => {
  const root = project(debt);
  assert.notEqual(notice({ root, stdin: read(root, "app/old_routes.py") }), "");
  assert.equal(notice({ root, stdin: read(root, "app/old_routes.py") }), "");
  assert.notEqual(notice({ root, stdin: read(root, "web/legacy.tsx") }), "");
  assert.notEqual(notice({ root, stdin: read(root, "app/old_routes.py", "other") }), "");
});

test("no_baseline_or_bad_input_gives_no_warning_and_never_throws", () => {
  const root = project();
  assert.equal(notice({ root, stdin: read(root, "app/old_routes.py") }), "");
  assert.equal(notice({ root, stdin: "not json" }), "");
});
