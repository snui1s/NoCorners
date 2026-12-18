import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import {
  CATEGORIES,
  audit,
  parseKnip,
  parseOxlint,
  parseRuff,
  parseSuppressionLines,
  parseVulture,
  renderReport,
} from "../skills/audit-code/scripts/audit.mjs";

const ROOT = "/p";

function project(files) {
  const root = mkdtempSync(join(tmpdir(), "audit-"));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

function snapshot(folder, base = folder) {
  return readdirSync(folder).flatMap((entry) => {
    const path = join(folder, entry);
    const info = statSync(path);
    return info.isDirectory() ? snapshot(path, base) : [`${path.slice(base.length)}:${info.size}:${info.mtimeMs}`];
  });
}

test("ruff findings keep only the codes the audit knows and map them to a kind", () => {
  const json = JSON.stringify([
    { code: "F401", message: "`os` imported but unused", filename: "/p/app.py", location: { row: 1 } },
    { code: "E722", message: "Do not use bare `except`", filename: "/p/app.py", location: { row: 9 } },
    { code: "E501", message: "line too long", filename: "/p/app.py", location: { row: 3 } },
  ]);
  const found = parseRuff(json, ROOT);
  assert.deepEqual(found.map((f) => [f.category, f.code, f.line]), [["unused-local", "F401", 1], ["swallowed-error", "E722", 9]]);
});

test("vulture reports unused functions as check-first and leaves imports to ruff", () => {
  const output = [
    "/p/api/routes.py:12: unused function 'health' (60% confidence)",
    "/p/api/routes.py:2: unused import 'os' (90% confidence)",
    "/p/api/db.py:7: unused variable 'x' (60% confidence)",
  ].join("\n");
  const found = parseVulture(output, ROOT);
  assert.equal(found.length, 1);
  assert.equal(found[0].category, "dead-code");
  assert.match(found[0].message, /60% sure/);
  assert.match(found[0].message, /decorator or the framework/);
});

test("oxlint lines map the rules the audit asks for and drop the rest", () => {
  const output = [
    "/p/a.ts:3:7: Empty block statement. [Error/eslint(no-empty)]",
    "/p/a.ts:5:1: `console` is not allowed [Warning/eslint(no-console)]",
    "/p/a.ts:9:1: something else [Error/eslint(eqeqeq)]",
  ].join("\n");
  const found = parseOxlint(output, ROOT);
  assert.deepEqual(found.map((f) => [f.category, f.line]), [["swallowed-error", 3], ["leftover", 5]]);
});

test("knip output becomes unused files, exports and dependencies, all check-first", () => {
  const json = JSON.stringify({
    files: ["/p/src/old.ts"],
    issues: [
      { file: "/p/src/a.ts", exports: [{ name: "helper", line: 4 }], types: [{ name: "Props", line: 8 }], dependencies: [{ name: "left-pad" }] },
    ],
  });
  const found = parseKnip(json, ROOT);
  assert.deepEqual(found.map((f) => f.code), ["unused-file", "unused-export", "unused-type", "unused-dependency"]);
  assert.ok(found.every((f) => f.category === "dead-code"));
  assert.equal(found[0].file, "src/old.ts");
});

test("suppression checker lines split into switched-off checks and comment slop", () => {
  const output = ["a.ts:4: `as any` is not allowed; narrow or decode the value", "a.ts:9: decorative separator comment"].join("\n");
  assert.deepEqual(parseSuppressionLines(output, ROOT).map((f) => f.category), ["suppression", "comment-slop"]);
});

test("every kind has a title and says whether removing it is safe", () => {
  for (const info of Object.values(CATEGORIES)) {
    assert.ok(info.title.length > 0);
    assert.ok(info.advice.length > 0);
  }
});

test("the report names each tool that did not run instead of staying silent", () => {
  const root = project({ "src/a.ts": "export const a = 1 as any;\n" });
  const empty = mkdtempSync(join(tmpdir(), "audit-tools-"));
  const result = audit(root, empty);
  const report = renderReport(result);
  assert.ok(result.notRun.some((tool) => tool.name === "knip"));
  assert.match(report, /NOT run: knip, not installed/);
  assert.match(report, /`as any` is not allowed/);
  assert.match(report, /## Not checked/);
});

test("the audit leaves the project exactly as it found it", () => {
  const root = project({ "src/a.ts": "export const a = 1 as any;\n", "api/app.py": "import os\n" });
  const empty = mkdtempSync(join(tmpdir(), "audit-tools-"));
  const before = snapshot(root);
  audit(root, empty);
  assert.deepEqual(snapshot(root), before);
});

test("a folder with no code gives an empty report, not an error", () => {
  const root = project({ "README.md": "hello\n" });
  const report = renderReport(audit(root, mkdtempSync(join(tmpdir(), "audit-tools-"))));
  assert.match(report, /0 findings/);
});

test("NoCorners' own tool folders are not reported as the project's code", async () => {
  const { OWN_TOOLS } = await import("../skills/audit-code/scripts/audit.mjs");
  assert.ok(OWN_TOOLS.test(".claude/hooks/guardrails/baseline.mjs"));
  assert.ok(OWN_TOOLS.test(".agents/skills/setup-guardrails/scripts/install.mjs"));
  assert.ok(OWN_TOOLS.test("web/tools/guardrails/typescript/check-route-files.mjs"));
  assert.ok(!OWN_TOOLS.test("web/src/tools/helper.ts"));
});

test("knip runs once per package.json folder, not on build output", async () => {
  const { packageFolders } = await import("../skills/audit-code/scripts/audit.mjs");
  const root = project({ "web/package.json": "{}", "web/node_modules/x/package.json": "{}", "web/.next/package.json": "{}", "api/app.py": "" });
  assert.deepEqual(packageFolders(root).map((folder) => folder.slice(root.length + 1).replaceAll("\\", "/")), ["web"]);
});

test("knip paths are read from the folder it ran in", () => {
  const found = parseKnip(JSON.stringify({ files: ["src/old.ts"] }), ROOT, `${ROOT}/web`);
  assert.equal(found[0].file, "web/src/old.ts");
});

test("knip unused files are read from each issue", () => {
  const found = parseKnip(JSON.stringify({ issues: [{ file: "src/orphan.ts", files: [{ name: "src/orphan.ts" }] }] }), ROOT);
  assert.deepEqual(found.map((f) => [f.code, f.file]), [["unused-file", "src/orphan.ts"]]);
});

test("vulture skips whole folders, never every path that contains a word like out", async () => {
  const { vultureExcludes } = await import("../skills/audit-code/scripts/audit.mjs");
  assert.ok(vultureExcludes().split(",").every((pattern) => /^\*\/[^/*]+\/\*$/.test(pattern)));
});

test("build output of a Rust app is not audited, and prints are listed once per file", async () => {
  const { SKIPPED } = await import("../skills/audit-code/scripts/audit.mjs");
  assert.ok(SKIPPED.includes("target"));
  const finding = (line) => ({ file: "bin/cli.js", line, category: "leftover", code: "no-console", message: "m" });
  const report = renderReport({ root: "/p", findings: [finding(1), finding(2), finding(9)], ran: [], notRun: [], languages: {} });
  assert.match(report, /- bin\/cli\.js: 3 places \(line 1, 2, 9\)/);
  assert.equal((report.match(/^- bin\/cli\.js:\d+:/gm) ?? []).length, 0);
});

test("a file belongs to the deepest package folder, so a parent run does not judge a nested app", async () => {
  const { ownerFolder } = await import("../skills/audit-code/scripts/audit.mjs");
  const root = project({ "package.json": "{}", "website/package.json": "{}", "website/astro.config.mjs": "", "src/a.ts": "" });
  const folders = [root, join(root, "website")];
  assert.equal(ownerFolder(root, "website/astro.config.mjs", folders), join(root, "website"));
  assert.equal(ownerFolder(root, "src/a.ts", folders), root);
});

test("findings inside build output are dropped even when a checker walked into it", () => {
  const root = project({ "src-tauri/target/release/out/a.ts": "const b = 1 as any;\n", "src/a.ts": "const a = 1 as any;\n" });
  const files = audit(root, mkdtempSync(join(tmpdir(), "audit-tools-"))).findings.map((finding) => finding.file);
  assert.ok(files.includes("src/a.ts"));
  assert.ok(files.every((file) => !file.includes("target/")));
});
