import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { checkSite } from "./check-site.mjs";

/** A scratch repository with a committed site/ and no site/node_modules. */
function project(css) {
  const root = mkdtempSync(join(tmpdir(), "check-site-"));
  mkdirSync(join(root, "site/src/app"), { recursive: true });
  writeFileSync(join(root, "site/src/app/globals.css"), css);
  for (const args of [["init", "-q"], ["add", "-A"], ["-c", "user.email=t@example.com", "-c", "user.name=t", "commit", "-qm", "start"]]) {
    spawnSync("git", args, { cwd: root });
  }
  return root;
}

test("an_unchanged_site_without_node_modules_passes_with_a_note", () => {
  const result = checkSite({ root: project(":root {\n  --bad: #b3261e;\n}\n") });
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /skipped: no site\/node_modules and site\/ is unchanged/);
});

test("a_changed_site_without_node_modules_fails_with_what_to_run", () => {
  const root = project(":root {\n  --bad: #b3261e;\n}\n");
  writeFileSync(join(root, "site/src/app/globals.css"), ":root {\n  --bad: #a8321a;\n}\n");
  const result = checkSite({ root });
  assert.equal(result.status, 1);
  assert.match(result.output, /Run `npm ci` in site\//);
});

test("a_colour_in_site_css_fails_even_without_node_modules", () => {
  const result = checkSite({ root: project(".danger {\n  color: #ffffff;\n}\n") });
  assert.equal(result.status, 1);
  assert.match(result.output, /site css-colours failed:[^]*globals\.css:2: hard-coded colour/);
});
