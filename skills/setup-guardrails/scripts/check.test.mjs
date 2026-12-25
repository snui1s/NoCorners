import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const hooks = resolve(dirname(fileURLToPath(import.meta.url)), "../assets/hooks");
const BAD = "node -e \"if (require('fs').existsSync('bad')) { console.log('bad:1:1: E1 no'); process.exit(1) }\"";

function run(cwd, command, ...args) {
  // A real pipe that stays open would hang a script that reads stdin; the timeout turns that into a failure.
  return spawnSync(command, args, { cwd, encoding: "utf8", timeout: 60_000 });
}

/** A git repository with the hooks installed in `folder`, the way install.mjs lays them out. */
function repository(folder = ".") {
  const top = realpathSync.native(mkdtempSync(join(tmpdir(), "check-")));
  run(top, "git", "init", "-q");
  run(top, "git", "config", "user.email", "test@example.com");
  run(top, "git", "config", "user.name", "Test");
  const root = join(top, folder);
  cpSync(hooks, join(root, ".claude/hooks/guardrails"), { recursive: true });
  writeFileSync(join(root, ".claude/guardrails.json"), JSON.stringify({ fullCheck: [BAD] }));
  return { top, root, script: join(root, ".claude/hooks/guardrails/check.mjs") };
}

const check = (cwd, script, ...args) => run(cwd, process.execPath, script, ...args);

test("passes_and_fails_with_an_exit_code_from_any_folder_of_the_project", () => {
  const { root, script } = repository();
  mkdirSync(join(root, "src"));
  assert.equal(check(join(root, "src"), script).status, 0);
  writeFileSync(join(root, "bad"), "");
  const failed = check(join(root, "src"), script);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /E1 no/);
});

test("says_so_when_there_is_no_config", () => {
  const { script } = repository();
  const result = check(mkdtempSync(join(tmpdir(), "empty-")), script);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /guardrails\.json/);
});

for (const folder of [".", "apps/my shop"]) {
  test(`the_git_hook_stops_a_bad_commit_and_lets_a_good_one_through (project in ${folder})`, () => {
    const { top, root, script } = repository(folder);
    assert.equal(check(root, script, "--install-git-hook").status, 0);
    writeFileSync(join(root, "bad"), "");
    run(top, "git", "add", "-A");
    const blocked = run(top, "git", "commit", "-m", "bad");
    assert.notEqual(blocked.status, 0);
    assert.match(blocked.stderr, /E1 no/);

    run(top, "git", "rm", "-q", "-f", join(root, "bad"));
    const passed = run(top, "git", "commit", "-m", "good");
    assert.equal(passed.status, 0, passed.stderr);
  });
}

test("an_existing_pre_commit_hook_is_kept_and_the_line_to_add_is_printed", () => {
  const { top, root, script } = repository();
  const hook = join(top, ".git/hooks/pre-commit");
  mkdirSync(dirname(hook), { recursive: true });
  writeFileSync(hook, "#!/bin/sh\necho mine\n");
  const result = check(root, script, "--install-git-hook");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /node ".claude\/hooks\/guardrails\/check\.mjs"/);
  assert.equal(readFileSync(hook, "utf8"), "#!/bin/sh\necho mine\n");
});

test("the_hook_goes_where_core_hooksPath_points", () => {
  const { top, root, script } = repository();
  run(top, "git", "config", "core.hooksPath", ".husky");
  assert.equal(check(root, script, "--install-git-hook").status, 0);
  assert.ok(existsSync(join(top, ".husky/pre-commit")));
});
