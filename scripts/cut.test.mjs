import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { defaultToolsDir, toolPaths } from "../skills/audit-code/scripts/audit.mjs";
import { GROUPS, applyGroups, changesSince, listFiles, planFrom, restoreBackup, takeBackup } from "../skills/cut-code/scripts/cut.mjs";

function project(files) {
  const root = mkdtempSync(join(tmpdir(), "cut-"));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

const scratch = () => mkdtempSync(join(tmpdir(), "cut-backup-"));
const read = (root, file) => readFileSync(join(root, file), "utf8");
const pass = () => ({ ok: true, output: "" });
const fail = () => ({ ok: false, output: "tests failed" });

/** A fixer that edits one file, deletes one and creates one: every kind of change a real tool makes. */
const messy = (root) => {
  writeFileSync(join(root, "a.py"), "changed\n");
  rmSync(join(root, "gone.ts"));
  writeFileSync(join(root, "new.txt"), "created\n");
};

test("backup and restore bring back an edited, a deleted and a created file", () => {
  const root = project({ "a.py": "import os\n", "gone.ts": "export const x = 1;\n" });
  const backup = scratch();
  const manifest = takeBackup(root, backup);
  messy(root);
  assert.deepEqual(changesSince(root, manifest), { changed: ["a.py"], deleted: ["gone.ts"], created: ["new.txt"] });
  assert.deepEqual(restoreBackup(backup), { restored: 2, removed: 1 });
  assert.equal(read(root, "a.py"), "import os\n");
  assert.equal(read(root, "gone.ts"), "export const x = 1;\n");
  assert.equal(existsSync(join(root, "new.txt")), false);
});

test("a failure after the cut puts every file back", () => {
  const root = project({ "a.py": "import os\n", "gone.ts": "export const x = 1;\n" });
  let runs = 0;
  const verify = () => (++runs === 1 ? pass() : fail());
  const result = applyGroups(root, ["unused-imports"], { verify, fixers: { "unused-imports": messy }, backupDir: scratch() });
  assert.equal(result.status, "restored");
  assert.equal(read(root, "a.py"), "import os\n");
  assert.equal(read(root, "gone.ts"), "export const x = 1;\n");
  assert.equal(existsSync(join(root, "new.txt")), false);
});

test("nothing is touched when the checks already fail before the cut", () => {
  const root = project({ "a.py": "import os\n" });
  let fixerRan = false;
  const result = applyGroups(root, ["unused-imports"], { verify: fail, fixers: { "unused-imports": () => { fixerRan = true; } }, backupDir: scratch() });
  assert.equal(result.status, "checks-failing-before");
  assert.equal(fixerRan, false);
  assert.equal(read(root, "a.py"), "import os\n");
});

test("when the checks pass both times the change stays and the backup is kept", () => {
  const root = project({ "a.py": "import os\n", "gone.ts": "export const x = 1;\n" });
  const backup = scratch();
  const result = applyGroups(root, ["unused-imports"], { verify: pass, fixers: { "unused-imports": messy }, backupDir: backup });
  assert.equal(result.status, "applied");
  assert.equal(read(root, "a.py"), "changed\n");
  assert.ok(existsSync(join(backup, "manifest.json")));
});

test("the backup lists every file outside dependencies and build output", () => {
  const root = project({ "src/a.ts": "", "node_modules/x/i.js": "", ".next/b.js": "", ".git/HEAD": "", "package.json": "{}" });
  assert.deepEqual(listFiles(root).sort(), ["package.json", "src/a.ts"]);
});

test("the plan leaves __init__.py alone and groups findings by what can be cut", () => {
  const finding = (file, code) => ({ file, line: 1, code, category: "x", message: "m" });
  const plan = planFrom([finding("a/__init__.py", "F401"), finding("a/b.py", "F401"), finding("web/x.ts", "unused-file"), finding("web/y.ts", "vulture-60")]);
  const byId = Object.fromEntries(plan.map((group) => [group.id, group.items.map((item) => item.file)]));
  assert.deepEqual(byId["unused-imports"], ["a/b.py"]);
  assert.deepEqual(byId["unused-files"], ["web/x.ts"]);
  assert.ok(Object.values(byId).flat().every((file) => file !== "web/y.ts"));
  assert.deepEqual(Object.keys(GROUPS), plan.map((group) => group.id));
});

const toolsReady = existsSync(toolPaths(defaultToolsDir()).ruff);

test("real ruff removes an unused import, keeps __init__.py, and a failing check restores it", { skip: !toolsReady }, async () => {
  const { realFixers } = await import("../skills/cut-code/scripts/cut.mjs");
  const files = { "m.py": "import os\nimport sys\nprint(sys.argv)\n", "pkg/__init__.py": "import os\n" };
  const keep = project(files);
  const applied = applyGroups(keep, ["unused-imports"], { verify: pass, fixers: realFixers(defaultToolsDir()), backupDir: scratch() });
  assert.equal(applied.status, "applied");
  assert.equal(read(keep, "m.py"), "import sys\nprint(sys.argv)\n");
  assert.equal(read(keep, "pkg/__init__.py"), "import os\n");
  const undo = project(files);
  let runs = 0;
  const verify = () => (++runs === 1 ? pass() : fail());
  assert.equal(applyGroups(undo, ["unused-imports"], { verify, fixers: realFixers(defaultToolsDir()), backupDir: scratch() }).status, "restored");
  assert.equal(read(undo, "m.py"), files["m.py"]);
});

test("a fixer's edits to agent folders and NoCorners' own tools are undone, the rest stay", () => {
  const root = project({ "src/a.ts": "export const a = 1;\n", ".agents/skills/x/run.mjs": "export const b = 2;\n" });
  const fixer = (folder) => {
    writeFileSync(join(folder, "src/a.ts"), "const a = 1;\n");
    writeFileSync(join(folder, ".agents/skills/x/run.mjs"), "const b = 2;\n");
  };
  const result = applyGroups(root, ["unused-exports"], { verify: pass, fixers: { "unused-exports": fixer }, backupDir: scratch() });
  assert.equal(result.status, "applied");
  assert.equal(read(root, "src/a.ts"), "const a = 1;\n");
  assert.equal(read(root, ".agents/skills/x/run.mjs"), "export const b = 2;\n");
  assert.deepEqual(result.changes.changed, ["src/a.ts"]);
});
