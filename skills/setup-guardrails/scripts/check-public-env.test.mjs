import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { findViolations, isSecretName } from "../assets/typescript/check-public-env.mjs";

const checker = resolve(dirname(fileURLToPath(import.meta.url)), "../assets/typescript/check-public-env.mjs");

test("names_that_end_in_a_secret_word_are_secrets", () => {
  for (const name of [
    "NEXT_PUBLIC_JWT_SECRET",
    "NEXT_PUBLIC_DB_PASSWORD",
    "NEXT_PUBLIC_STRIPE_SECRET_KEY",
    "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY",
    "NEXT_PUBLIC_DATABASE_URL",
    "NEXT_PUBLIC_GITHUB_TOKEN",
    "NEXT_PUBLIC_PRIVATE_KEY",
    "NEXT_PUBLIC_JWT_SECRET_V2",
  ]) {
    assert.ok(isSecretName(name), name);
  }
});

test("names_that_only_mention_a_secret_word_or_are_public_by_design_are_not_secrets", () => {
  for (const name of [
    "NEXT_PUBLIC_PASSWORD_MIN_LENGTH",
    "NEXT_PUBLIC_TOKEN_EXPIRY_SEC",
    "NEXT_PUBLIC_RESET_PASSWORD_URL",
    "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_API_URL",
    "NEXT_PUBLIC_SENTRY_DSN",
  ]) {
    assert.ok(!isSecretName(name), name);
  }
});

test("finds_secret_names_in_env_files_and_code_with_their_lines", () => {
  const env = "NEXT_PUBLIC_API_URL=https://x\nNEXT_PUBLIC_JWT_SECRET=abc\n";
  assert.deepEqual(findViolations(env).map((v) => v.line), [2]);
  const code = "const url = process.env.NEXT_PUBLIC_API_URL;\nconst key = process.env.NEXT_PUBLIC_DB_PASSWORD;\n";
  const found = findViolations(code);
  assert.deepEqual(found.map((v) => v.line), [2]);
  assert.match(found[0].message, /NEXT_PUBLIC_DB_PASSWORD/);
});

test("an_allowed_name_is_not_reported", () => {
  assert.deepEqual(findViolations("NEXT_PUBLIC_MAPBOX_TOKEN=pk.x\n", new Set(["NEXT_PUBLIC_MAPBOX_TOKEN"])), []);
});

test("the_command_scans_env_files_and_sources_and_prints_path_line_messages", () => {
  const root = mkdtempSync(join(tmpdir(), "public-env-"));
  mkdirSync(join(root, "src"));
  mkdirSync(join(root, "node_modules"));
  writeFileSync(join(root, ".env.local"), "NEXT_PUBLIC_JWT_SECRET=abc\n");
  writeFileSync(join(root, "src", "a.ts"), "export const t = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;\n");
  writeFileSync(join(root, "node_modules", "x.js"), "process.env.NEXT_PUBLIC_DB_PASSWORD;\n");
  writeFileSync(join(root, "notes.md"), "NEXT_PUBLIC_DB_PASSWORD\n");

  const failing = spawnSync(process.execPath, [checker, "."], { cwd: root, encoding: "utf8" });
  assert.equal(failing.status, 1);
  const lines = failing.stdout.trim().split(/\r?\n/).sort();
  assert.equal(lines.length, 2, failing.stdout);
  assert.match(lines[0], /^\.env\.local:1: a secret must not use the NEXT_PUBLIC_ prefix/);
  assert.match(lines[1], /a\.ts:1: .*NEXT_PUBLIC_MAPBOX_TOKEN/);

  const allowed = spawnSync(process.execPath, [checker, "--allow", "NEXT_PUBLIC_MAPBOX_TOKEN,NEXT_PUBLIC_JWT_SECRET", "."], { cwd: root, encoding: "utf8" });
  assert.equal(allowed.status, 0, allowed.stdout);
});
