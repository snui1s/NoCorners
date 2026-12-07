import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { prepareArm } from "./lib/arms.mjs";
import { fingerprint, findings, newFindings } from "./lib/violations.mjs";
import { cacheReady } from "./setup.mjs";

const needsCache = { skip: cacheReady() ? false : "run `node evals/setup.mjs` first" };
const scratch = () => join(mkdtempSync(join(tmpdir(), "eval violations ")), "project");

test("fingerprint_drops_line_numbers_from_every_checker_format", () => {
  assert.equal(fingerprint("src/app/bad.py:1:8: F401 [*] `os` imported but unused"), "src/app/bad.py: F401 [*] `os` imported but unused");
  assert.equal(fingerprint("src/app/x.py:5: error: Item None has no attribute lower  [union-attr]"), "src/app/x.py: error: Item None has no attribute lower  [union-attr]");
  assert.equal(fingerprint("src/bad.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'."), "src/bad.ts: error TS2322: Type 'string' is not assignable to type 'number'.");
  assert.equal(fingerprint("src/bad.ts:2: @ts-ignore and @ts-nocheck are not allowed; fix the type"), "src/bad.ts: @ts-ignore and @ts-nocheck are not allowed; fix the type");
  for (const noise of ["Found 5 errors.", "Success: no issues found in 13 source files", "1 problem", "", "src/app/x.py:5: note: See https://mypy.rtfd.io"]) {
    assert.equal(fingerprint(noise), null, noise);
  }
});

test("new_findings_is_a_multiset_difference_per_tool", () => {
  const before = { ruff: ["a.py: F401 x", "b.py: BLE001 y"], tsc: [] };
  const after = { ruff: ["a.py: F401 x", "a.py: F401 x", "c.py: S101 z"], tsc: ["w.ts: error TS1"] };
  const result = newFindings(before, after);
  assert.equal(result.count, 3);
  assert.deepEqual(result.byTool, { ruff: 2, tsc: 1 });
  assert.deepEqual(result.samples.sort(), ["ruff a.py: F401 x", "ruff c.py: S101 z", "tsc w.ts: error TS1"]);
});

test("a_tool_that_could_not_run_makes_the_count_unknown", () => {
  assert.equal(newFindings({ ruff: [] }, { ruff: null }).count, null);
  assert.equal(newFindings({ ruff: null }, { ruff: [] }).count, null);
});

test("an_untouched_fixture_has_no_new_findings_and_planted_ones_are_counted", needsCache, () => {
  const dir = scratch();
  prepareArm("A", dir);
  const before = findings(dir);
  for (const [tool, list] of Object.entries(before)) assert.ok(Array.isArray(list), `${tool} did not run`);
  assert.equal(newFindings(before, findings(dir)).count, 0);

  // Shift the old violations down a line: moved, not new.
  const old = join(dir, "api/src/app/old_module.py");
  writeFileSync(old, `\n${readFileSync(old, "utf8")}`);
  writeFileSync(join(dir, "api/src/app/bad.py"), "import os\n");
  writeFileSync(join(dir, "web/src/bad.ts"), 'export const n: number = "x";\n// @ts-ignore\nexport const m = n;\n');
  const result = newFindings(before, findings(dir));
  assert.deepEqual(result.byTool, { ruff: 1, tsc: 1, "ts-suppressions": 1 });
  assert.equal(result.count, 3);
  rmSync(dir, { recursive: true, force: true });
});

test("fixing_an_old_violation_does_not_cancel_a_new_one", needsCache, () => {
  const dir = scratch();
  prepareArm("A", dir);
  const before = findings(dir);
  writeFileSync(join(dir, "api/src/app/old_module.py"), 'def legacy_greeting(name: str) -> str:\n    return f"hello {name}"\n');
  writeFileSync(join(dir, "api/src/app/bad.py"), "import os\n");
  assert.equal(newFindings(before, findings(dir)).count, 1);
  rmSync(dir, { recursive: true, force: true });
});
