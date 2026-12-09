import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { DEFAULT_REQUIRED, ITEMS, appFolders, missing } from "../assets/typescript/check-route-files.mjs";

const checker = resolve(dirname(fileURLToPath(import.meta.url)), "../assets/typescript/check-route-files.mjs");

function project(files) {
  const root = mkdtempSync(join(tmpdir(), "route-files-"));
  for (const file of files) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), "");
  }
  return root;
}

function run(root, ...args) {
  const result = spawnSync(process.execPath, [checker, ...args, root], { encoding: "utf8" });
  return { status: result.status, lines: result.stdout.split("\n").filter(Boolean), stderr: result.stderr };
}

const COMPLETE = ["app/layout.tsx", "app/page.tsx", "app/not-found.tsx", "app/error.tsx", "app/global-error.tsx", "app/icon.svg"];

test("a_folder_that_is_not_a_next_app_is_ignored", () => {
  const root = project(["src/main.ts", "package.json"]);
  assert.deepEqual(run(root), { status: 0, lines: [], stderr: "" });
});

test("an_app_with_every_default_file_passes", () => {
  assert.equal(run(project(COMPLETE)).status, 0);
});

test("a_bare_app_reports_each_missing_file_against_its_layout_with_a_code_and_advice", () => {
  const { status, lines } = run(project(["app/layout.tsx", "app/page.tsx"]));
  assert.equal(status, 1);
  assert.equal(lines.length, DEFAULT_REQUIRED.length);
  for (const name of DEFAULT_REQUIRED) {
    assert.ok(lines.some((line) => /app\/layout\.tsx:1: \[missing-/.test(line) && line.includes(`[missing-${name}]`)), name);
  }
  assert.ok(lines.every((line) => line.includes(" add ")), "each line says what to add");
});

test("the_src_app_layout_is_found_too", () => {
  const { status, lines } = run(project(["src/app/layout.tsx"]));
  assert.equal(status, 1);
  assert.ok(lines[0].includes("src/app/layout.tsx:1:"));
});

test("a_favicon_in_public_counts_as_an_icon", () => {
  const files = COMPLETE.filter((file) => file !== "app/icon.svg");
  assert.equal(run(project([...files, "public/favicon.ico"])).status, 0);
  assert.equal(run(project(files)).status, 1);
});

test("a_favicon_ico_in_the_app_folder_counts_as_an_icon", () => {
  const files = COMPLETE.filter((file) => file !== "app/icon.svg");
  assert.equal(run(project([...files, "app/favicon.ico"])).status, 0);
});

test("a_dynamic_icon_file_counts_and_a_misnamed_one_does_not", () => {
  const files = COMPLETE.filter((file) => file !== "app/icon.svg");
  assert.equal(run(project([...files, "app/icon.tsx"])).status, 0);
  assert.equal(run(project([...files, "app/icons.svg"])).status, 1);
});

test("require_adds_names_and_skip_removes_them", () => {
  const root = project(COMPLETE);
  const required = run(root, "--require", "apple-icon,robots");
  assert.equal(required.status, 1);
  assert.deepEqual(required.lines.map((line) => line.match(/\[missing-([a-z-]+)\]/)[1]).sort(), ["apple-icon", "robots"]);
  const skipped = run(project(["app/layout.tsx"]), "--skip", "not-found,error,global-error,icon");
  assert.equal(skipped.status, 0);
});

test("an_unknown_name_is_an_error_not_a_silent_pass", () => {
  const result = run(project(COMPLETE), "--require", "sitemaps");
  assert.equal(result.status, 2);
  assert.ok(result.stderr.includes("sitemaps"));
});

test("a_monorepo_app_is_found_and_other_apps_are_checked_separately", () => {
  const root = project([...COMPLETE.map((file) => `web/${file}`), "admin/app/layout.tsx"]);
  const { lines } = run(root);
  assert.ok(lines.every((line) => line.includes("admin/app/layout.tsx")));
  assert.equal(lines.length, DEFAULT_REQUIRED.length);
  assert.deepEqual(appFolders(root).map((folder) => folder.slice(root.length + 1).split("\\").join("/")).sort(), ["admin/app", "web/app"]);
});

test("node_modules_and_build_output_are_not_searched", () => {
  const root = project(["node_modules/pkg/app/layout.tsx", ".next/server/app/layout.tsx", "app/layout.tsx", ...COMPLETE.slice(1)]);
  assert.equal(run(root).status, 0);
});

test("every_item_has_advice_and_a_matcher", () => {
  for (const [name, item] of Object.entries(ITEMS)) {
    assert.ok(item.advice.length > 20 && item.files.length > 0, name);
  }
  assert.ok(missing(project(["app/layout.tsx"]) + "/app", ["not-found"]).includes("not-found"));
});
