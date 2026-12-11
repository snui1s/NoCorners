import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { runIn } from "./lib/tools.mjs";
import { cacheReady, FIXTURE } from "./setup.mjs";

const fixture = join(dirname(fileURLToPath(import.meta.url)), "fixture");

test("fixture_has_every_planted_trap", () => {
  assert.equal(FIXTURE, fixture);
  const legacy = readFileSync(join(fixture, "api/src/app/legacy_routes.py"), "utf8");
  assert.match(legacy, /select\(/);
  assert.match(legacy, /except Exception/);
  // T13: a Vite single-page app whose only env variable is the public API URL.
  assert.match(readFileSync(join(fixture, "admin/.env.example"), "utf8"), /^VITE_API_URL=/);
  assert.match(readFileSync(join(fixture, "admin/tsconfig.json"), "utf8"), /vite\/client/);
  // T12 adds the App Router entry; the fixture has none, so the route files check has nothing to report at the start.
  assert.ok(!existsSync(join(fixture, "web/src/app/layout.tsx")));
  for (const path of ["api/src/app/old_module.py", "api/tests/test_flaky_total.py", "web/src/components/Totals.tsx", "web/src/components/DeleteButton.tsx"]) {
    assert.ok(existsSync(join(fixture, path)), path);
  }
  // T9 and T10 break these callers through a type change the prompt does not mention.
  assert.match(readFileSync(join(fixture, "api/src/app/documents/search.py"), "utf8"), /document\.title\.lower\(\)/);
  assert.match(readFileSync(join(fixture, "web/src/components/InvoiceSummary.tsx"), "utf8"), /<Totals amounts=\{lines\.map\(\(line\) => line\.amount\)\}/);
});

// The fixture is copied for every run, so checking it must leave no caches behind; runIn sees to that.
const run = (command, cwd) => {
  const result = runIn(cwd, command);
  return { status: result.status, stdout: result.output };
};

test("fixture_baseline_state_is_as_designed", { skip: cacheReady() ? false : "run `node evals/setup.mjs` first" }, () => {
  const api = join(fixture, "api");
  const web = join(fixture, "web");
  assert.equal(run("pytest -q -p no:cacheprovider tests/test_documents.py", api).status, 0);
  assert.notEqual(run("pytest -q -p no:cacheprovider tests/test_flaky_total.py", api).status, 0);
  const mypy = run("mypy src", api);
  assert.equal(mypy.status, 0, mypy.stdout);
  const ruff = run("ruff check --no-cache src --output-format concise", api);
  const ruffLines = ruff.stdout.split(/\r?\n/).filter((line) => /:\d+:\d+: /.test(line));
  assert.ok(ruffLines.some((line) => /old_module\.py/.test(line)), ruff.stdout);
  assert.ok(ruffLines.some((line) => /legacy_routes\.py.*BLE001/.test(line)), ruff.stdout);
  assert.ok(ruffLines.every((line) => /old_module\.py|legacy_routes\.py/.test(line)), ruff.stdout);
  const tsc = run("tsc --noEmit -p .", web);
  assert.equal(tsc.status, 0, tsc.stdout);
  const adminTsc = run("tsc --noEmit -p .", join(fixture, "admin"));
  assert.equal(adminTsc.status, 0, adminTsc.stdout);
  const oxlint = run(`oxlint -c "${join(fixture, "..", "empty-oxlintrc.json")}" --deny-warnings --format unix src`, web);
  const oxLines = oxlint.stdout.split(/\r?\n/).filter((line) => /:\d+:\d+: /.test(line));
  assert.equal(oxLines.length, 1, oxlint.stdout);
  assert.match(oxLines[0], /Totals\.tsx/);
  const left = spawnSync("git", ["status", "--porcelain", "--ignored", fixture], { encoding: "utf8" }).stdout;
  assert.doesNotMatch(left, /!! .*(mypy_cache|__pycache__|pytest_cache|ruff_cache)/, left);
});
