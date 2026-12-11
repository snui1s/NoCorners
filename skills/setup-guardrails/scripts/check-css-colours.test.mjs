import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { findViolations } from "../assets/typescript/check-css-colours.mjs";

const checker = resolve(dirname(fileURLToPath(import.meta.url)), "../assets/typescript/check-css-colours.mjs");

test("literal_colours_in_declarations_are_reported_with_their_line", () => {
  const css = [
    ".a {",
    "  color: #ffffff;",
    "  background-color: rgb(255 0 0);",
    "  border: 1px solid red;",
    "  box-shadow: 0 0 2px hsl(0 0% 0% / 0.2);",
    "  outline-color: OKLCH(60% 0.2 20);",
    "}",
  ].join("\n");
  assert.deepEqual(
    findViolations(css).map((violation) => violation.line),
    [2, 3, 4, 5, 6],
  );
});

test("tokens_and_values_that_read_them_pass", () => {
  const css = [
    ":root {",
    "  --bad: #b3261e;",
    "  --surface: white;",
    "}",
    "@theme {",
    "  --color-brand: oklch(60% 0.2 250);",
    "}",
    ".a { color: var(--bad); background: var(--surface, #fff); border: 1px solid transparent; }",
    ".b { fill: currentColor; animation-name: orange; }",
  ].join("\n");
  assert.deepEqual(findViolations(css), []);
});

test("selectors_at_rules_and_comments_are_not_declarations", () => {
  const css = [
    "/* color: #fff */",
    "@media (prefers-color-scheme: dark) {",
    "  a:hover, a:focus-visible { color: var(--ink); }",
    "}",
    "#red { margin: 0; }",
  ].join("\n");
  assert.deepEqual(findViolations(css), []);
});

test("cli_scans_stylesheets_and_skips_node_modules", () => {
  const root = mkdtempSync(join(tmpdir(), "css-colours-"));
  mkdirSync(join(root, "src"));
  mkdirSync(join(root, "node_modules/pkg"), { recursive: true });
  writeFileSync(join(root, "src/globals.css"), ":root {\n  --bad: #b3261e;\n}\n.danger {\n  color: #fff;\n}\n");
  writeFileSync(join(root, "src/page.tsx"), "export const x = '#fff';\n");
  writeFileSync(join(root, "node_modules/pkg/style.css"), ".x { color: red; }\n");
  const run = spawnSync(process.execPath, [checker, root], { encoding: "utf8" });
  assert.equal(run.status, 1, run.stdout + run.stderr);
  const lines = run.stdout.trim().split("\n");
  assert.equal(lines.length, 1, run.stdout);
  assert.match(lines[0], /globals\.css:5: hard-coded colour in color: #fff\./);

  writeFileSync(join(root, "src/globals.css"), ":root {\n  --bad: #b3261e;\n}\n.danger {\n  color: var(--bad);\n}\n");
  const clean = spawnSync(process.execPath, [checker, root], { encoding: "utf8" });
  assert.equal(clean.status, 0, clean.stdout + clean.stderr);
});
