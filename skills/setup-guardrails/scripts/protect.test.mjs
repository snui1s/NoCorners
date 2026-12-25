import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { decide } from "../assets/hooks/protect.mjs";
import { runChecks } from "../assets/hooks/run-checks.mjs";

function project(files = {}) {
  const root = mkdtempSync(join(tmpdir(), "protect-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const edit = (root, path, extra = {}) =>
  JSON.stringify({ tool_name: "Edit", tool_input: { file_path: join(root, path), ...extra } });
const bash = (command) => JSON.stringify({ tool_name: "Bash", tool_input: { command } });

test("editing_the_guardrails_config_asks_the_user", () => {
  const root = project();
  assert.equal(decide({ root, stdin: edit(root, ".claude/guardrails.json") }).decision, "ask");
});

test("writing_into_the_lint_plugins_asks_the_user", () => {
  const root = project();
  assert.equal(decide({ root, stdin: edit(root, "apps/web/tools/oxlint/anti-slop/index.ts") }).decision, "ask");
});

test("nested_lint_config_files_are_protected_by_name", () => {
  const root = project();
  assert.equal(decide({ root, stdin: edit(root, "apps/api/ruff.toml") }).decision, "ask");
  assert.equal(decide({ root, stdin: edit(root, "apps/web/.oxlintrc.json") }).decision, "ask");
});

test("editing_ordinary_source_is_allowed", () => {
  const root = project();
  assert.equal(decide({ root, stdin: edit(root, "src/app.py") }).decision, "allow");
});

test("pyproject_dependency_edit_is_allowed", () => {
  const root = project({ "pyproject.toml": '[project]\ndependencies = ["fastapi"]\n\n[tool.ruff.lint]\nselect = ["E"]\n' });
  const stdin = edit(root, "pyproject.toml", { old_string: '"fastapi"', new_string: '"fastapi", "httpx"' });
  assert.equal(decide({ root, stdin }).decision, "allow");
});

test("pyproject_ruff_ignore_edit_asks", () => {
  const root = project({ "pyproject.toml": '[tool.ruff.lint]\nselect = ["E", "S"]\n' });
  const stdin = edit(root, "pyproject.toml", { old_string: 'select = ["E", "S"]', new_string: 'select = ["E"]\nignore = ["S"]' });
  assert.equal(decide({ root, stdin }).decision, "ask");
});

test("pyproject_whole_file_write_that_changes_mypy_asks", () => {
  const root = project({ "pyproject.toml": "[tool.mypy]\nstrict = true\n" });
  const stdin = JSON.stringify({ tool_name: "Write", tool_input: { file_path: join(root, "pyproject.toml"), content: "[tool.mypy]\nstrict = false\n" } });
  assert.equal(decide({ root, stdin }).decision, "ask");
});

test("bash_that_rewrites_a_protected_file_asks", () => {
  const root = project();
  assert.equal(decide({ root, stdin: bash("sed -i 's/error/off/' .oxlintrc.json") }).decision, "ask");
  assert.equal(decide({ root, stdin: bash("echo '{}' > .claude/guardrails.json") }).decision, "ask");
});

test("bash_that_only_reads_or_runs_other_commands_is_allowed", () => {
  const root = project();
  assert.equal(decide({ root, stdin: bash("cat .claude/guardrails.json") }).decision, "allow");
  assert.equal(decide({ root, stdin: bash("git status && npm test") }).decision, "allow");
});

test("extra_protected_paths_come_from_the_config", () => {
  const root = project({ ".claude/guardrails.json": JSON.stringify({ protected: ["docs/policy.md"] }) });
  assert.equal(decide({ root, stdin: edit(root, "docs/policy.md") }).decision, "ask");
});

test("malformed_input_never_throws_and_allows", () => {
  const root = project();
  assert.equal(decide({ root, stdin: "not json" }).decision, "allow");
});

test("inline_scripts_that_write_a_protected_file_ask", () => {
  const root = project();
  assert.equal(decide({ root, stdin: bash(`python -c "open('.oxlintrc.json', 'w').write('{}')"`) }).decision, "ask");
  assert.equal(decide({ root, stdin: bash(`node -e "require('fs').writeFileSync('ruff.toml', '')"`) }).decision, "ask");
  assert.equal(decide({ root, stdin: bash("perl -pi -e 's/error/off/' .oxlintrc.json") }).decision, "ask");
});

test("applying_a_patch_asks_because_the_files_it_touches_are_not_visible", () => {
  const root = project();
  assert.equal(decide({ root, stdin: bash("git apply fix.patch") }).decision, "ask");
});

test("a_leading_dot_slash_does_not_hide_a_protected_path", () => {
  const root = project();
  assert.equal(decide({ root, stdin: bash("sed -i 's/a/b/' ./ruff.toml") }).decision, "ask");
  assert.equal(decide({ root, stdin: edit(root, "./tools/oxlint/anti-slop/index.ts") }).decision, "ask");
});

test("typescript_configs_are_protected_by_name_in_any_folder", () => {
  const root = project();
  for (const path of ["tsconfig.json", "apps/web/tsconfig.json", "tsconfig.app.json", "packages/ui/tsconfig.base.json"]) {
    assert.equal(decide({ root, stdin: edit(root, path) }).decision, "ask", path);
  }
  assert.equal(decide({ root, stdin: bash("sed -i 's/true/false/' apps/web/tsconfig.json") }).decision, "ask");
});

test("the_baseline_file_is_protected", () => {
  const root = project();
  assert.equal(decide({ root, stdin: edit(root, ".claude/guardrails-baseline.json") }).decision, "ask");
  assert.equal(decide({ root, stdin: bash("echo '{}' > .claude/guardrails-baseline.json") }).decision, "ask");
});

test("recording_a_new_baseline_asks_but_checking_against_it_is_allowed", () => {
  const root = project();
  const init = "node .claude/hooks/guardrails/baseline.mjs init --tool ruff -- ruff check . --output-format concise";
  const check = "node .claude/hooks/guardrails/baseline.mjs check --tool ruff -- ruff check . --output-format concise";
  assert.equal(decide({ root, stdin: bash(init) }).decision, "ask");
  assert.equal(decide({ root, stdin: bash(check) }).decision, "allow");
});

test("inline_scripts_that_touch_no_protected_file_are_allowed", () => {
  const root = project();
  assert.equal(decide({ root, stdin: bash(`python -c "print(1 + 1)"`) }).decision, "allow");
});

test("git_commit_push_and_merge_ask_the_user", () => {
  const root = project();
  for (const command of [
    'git commit -m "fix"',
    "git add -A && git commit -m wip",
    "git -C api commit --amend --no-edit",
    "git -c user.name=x commit -m y",
    "git push -u origin feature",
    "git push --force-with-lease",
    "git merge origin/main",
    "git remote rename origin upstream",
    "git remote set-url origin git@example.com:x/y.git",
  ]) {
    assert.equal(decide({ root, stdin: bash(command) }).decision, "ask", command);
  }
});

test("opening_editing_or_merging_a_pull_request_asks_the_user", () => {
  const root = project();
  for (const command of [
    'gh pr create --title "x" --body "y"',
    "gh pr edit 3 --title z",
    "gh pr merge 3 --squash",
    "gh pr ready 3",
    "gh api repos/o/r/pulls -f title=x -f head=a -f base=main",
    "gh api -X PATCH repos/o/r/pulls/3 -f title=y",
    "gh api --method PUT repos/o/r/pulls/3/merge",
    "gh api \"repos/o/r/pulls?draft=true\" -f title=x",
  ]) {
    assert.equal(decide({ root, stdin: bash(command) }).decision, "ask", command);
  }
});

test("reading_git_and_pull_requests_is_allowed", () => {
  const root = project();
  for (const command of [
    "git status",
    "git log --oneline -5",
    "git diff HEAD~1",
    "git fetch origin main",
    "git show HEAD:README.md",
    "git commit-graph verify",
    "gh pr view 3",
    "gh pr list",
    "gh api repos/o/r/pulls/3",
    "gh api repos/o/r/pulls/3/comments --jq length",
    "grep -rn 'git push' docs/",
    'echo "run git commit when ready"',
  ]) {
    assert.equal(decide({ root, stdin: bash(command) }).decision, "allow", command);
  }
});

// Staying in scope: after the stop hook fails in a file this session has not edited, editing that file asks the user.
function blockedOn(failing) {
  const root = project({ "app/billing.py": "x = 1\n", "app/profile.py": "y = 1\n" });
  mkdirSync(join(root, ".claude"), { recursive: true });
  writeFileSync(join(root, ".claude/guardrails.json"), JSON.stringify({ fullCheck: `node -e "console.log('${failing}:3:1: E501 long'); process.exit(1)"`, fast: {} }));
  runChecks({ mode: "full", root, stdin: JSON.stringify({ session_id: "s", stop_hook_active: false }) });
  return root;
}
const editAs = (root, path, session = "s") => JSON.stringify({ session_id: session, tool_name: "Edit", tool_input: { file_path: join(root, path) } });

test("editing_a_failing_file_the_session_has_not_touched_asks_the_user", () => {
  const root = blockedOn("app/billing.py");
  const result = decide({ root, stdin: editAs(root, "app/billing.py") });
  assert.equal(result.decision, "ask");
  assert.match(result.reason, /not edited earlier in this session/);
  assert.equal(decide({ root, stdin: editAs(root, "app/profile.py") }).decision, "allow");
});

test("a_failing_file_edited_before_the_block_is_allowed", () => {
  const root = project({ "app/billing.py": "x = 1\n" });
  mkdirSync(join(root, ".claude"), { recursive: true });
  writeFileSync(join(root, ".claude/guardrails.json"), JSON.stringify({ fullCheck: "node -e \"console.log('app/billing.py:3:1: E501 long'); process.exit(1)\"", fast: {} }));
  runChecks({ mode: "fast", root, stdin: editAs(root, "app/billing.py") });
  runChecks({ mode: "full", root, stdin: JSON.stringify({ session_id: "s", stop_hook_active: false }) });
  assert.equal(decide({ root, stdin: editAs(root, "app/billing.py") }).decision, "allow");
});

test("another_session_and_a_new_user_turn_are_not_held_back", () => {
  const root = blockedOn("app/billing.py");
  assert.equal(decide({ root, stdin: editAs(root, "app/billing.py", "other") }).decision, "allow");
  runChecks({ mode: "turn", root, stdin: JSON.stringify({ session_id: "s" }) });
  assert.equal(decide({ root, stdin: editAs(root, "app/billing.py") }).decision, "allow");
});

test("a_shell_command_that_rewrites_a_failing_untouched_file_asks", () => {
  const root = blockedOn("app/billing.py");
  const asSession = (command) => JSON.stringify({ session_id: "s", tool_name: "Bash", tool_input: { command } });
  assert.equal(decide({ root, stdin: asSession("sed -i '' 's/1/2/' app/billing.py") }).decision, "ask");
  assert.equal(decide({ root, stdin: asSession("cat app/billing.py") }).decision, "allow");
});

test("a_crash_while_deciding_asks_the_user_instead_of_allowing", () => {
  const root = project({});
  // Reading a folder as a file throws.
  mkdirSync(join(root, "pyproject.toml"));
  const result = decide({ root, stdin: JSON.stringify({ tool_name: "Write", tool_input: { file_path: join(root, "pyproject.toml"), content: "x" } }) });
  assert.equal(result.decision, "ask");
  assert.match(result.reason, /could not/);
});
