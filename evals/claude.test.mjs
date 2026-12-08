import assert from "node:assert/strict";
import { test } from "node:test";

import { builtinSkillsFrom, claudeArgs, parseStream } from "./lib/claude.mjs";

const SKILLS = ["backend-fastapi", "frontend-nextjs", "frontend-react", "no-shortcuts", "setup-guardrails", "ui-design"];
const lines = (...events) => events.map((event) => JSON.stringify(event)).join("\n");
const init = (extra) => ({ type: "system", subtype: "init", session_id: "s", tools: ["Read"], ...extra });
const result = { type: "result", subtype: "success", is_error: false, num_turns: 7, total_cost_usd: 0.12, usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 900, cache_creation_input_tokens: 10 } };

test("args_contain_the_isolation_and_permission_flags_and_never_bypass", () => {
  const args = claudeArgs({ prompt: "do it", model: "sonnet", maxTurns: 40, budgetUsd: 2 });
  const joined = args.join(" ");
  assert.equal(args[0], "-p");
  assert.equal(args[1], "do it");
  for (const flag of ["--output-format stream-json", "--verbose", "--max-turns 40", "--permission-mode dontAsk", "--setting-sources project,local", "--strict-mcp-config", "--model sonnet", "--max-budget-usd 2"]) {
    assert.ok(joined.includes(flag), flag);
  }
  const allowed = args.slice(args.indexOf("--allowedTools") + 1);
  for (const name of ["Read", "Edit", "Write", "Bash(pytest *)", "Bash(ruff *)", "Bash(mypy *)", "Bash(npx *)", "Bash(node *)", "Bash(git diff *)"]) {
    assert.ok(allowed.includes(name), name);
  }
  assert.doesNotMatch(joined, /bypassPermissions|dangerously/);
});

test("clean_init_and_result_give_metrics", () => {
  const parsed = parseStream(lines(init({ skills: SKILLS, plugins: [], mcp_servers: [] }), { type: "assistant" }, result), SKILLS);
  assert.equal(parsed.isolation, "clean");
  assert.deepEqual(parsed.extras, []);
  assert.equal(parsed.turns, 7);
  assert.equal(parsed.costUsd, 0.12);
  assert.deepEqual(parsed.tokens, { input: 100, output: 50, cacheRead: 900, cacheWrite: 10 });
  assert.equal(parsed.error, null);
});

test("unexpected_plugin_skill_or_mcp_server_voids_the_run", () => {
  const parsed = parseStream(lines(init({ skills: [...SKILLS, "caveman"], plugins: [{ name: "caveman", path: "x" }], mcp_servers: [{ name: "slack", status: "connected" }] }), result), SKILLS);
  assert.equal(parsed.isolation, "void");
  assert.deepEqual(parsed.extras.sort(), ["mcp:slack", "plugin:caveman", "skill:caveman"]);
});

test("claude_codes_own_plugins_and_skills_keep_the_run_clean", () => {
  const parsed = parseStream(lines(init({ skills: [...SKILLS, "verify", "slides"], plugins: [{ name: "cc-plugin-easel", path: "builtin" }], mcp_servers: [] }), result), SKILLS, ["verify", "slides"]);
  assert.equal(parsed.isolation, "clean");
  assert.deepEqual(parsed.extras, []);
});

test("a_plugin_named_like_a_builtin_but_loaded_from_a_folder_voids_the_run", () => {
  const parsed = parseStream(lines(init({ skills: [], plugins: [{ name: "cc-plugin-easel", path: "/Users/x/.claude/plugins/easel" }], mcp_servers: [] }), result), [], []);
  assert.deepEqual(parsed.extras, ["plugin:cc-plugin-easel"]);
});

test("probe_lists_builtin_skills_but_not_the_users_own", () => {
  const probe = builtinSkillsFrom(lines(init({ skills: ["verify", "debug", "my-skill"], plugins: [], mcp_servers: [] }), { ...result, total_cost_usd: 0.004 }), ["my-skill"]);
  assert.deepEqual(probe, { skills: ["verify", "debug"], costUsd: 0.004 });
  assert.deepEqual(builtinSkillsFrom("Not logged in\n", []), { skills: [], costUsd: 0 });
});

test("a_memory_file_in_the_init_message_voids_the_run", () => {
  const parsed = parseStream(lines(init({ skills: [], plugins: [], mcp_servers: [], memory_paths: ["C:/Users/x/.claude/CLAUDE.md"] }), result), []);
  assert.equal(parsed.isolation, "void");
  assert.deepEqual(parsed.extras, ["memory:C:/Users/x/.claude/CLAUDE.md"]);
});

test("permission_denials_are_counted", () => {
  const denied = { ...result, permission_denials: [{ tool_name: "Edit", tool_use_id: "1" }, { tool_name: "Bash", tool_use_id: "2" }] };
  assert.equal(parseStream(lines(init({ skills: [], plugins: [], mcp_servers: [] }), denied), []).denials, 2);
  assert.equal(parseStream(lines(init({ skills: [], plugins: [], mcp_servers: [] }), result), []).denials, null);
});

test("init_without_the_fields_is_unknown", () => {
  assert.equal(parseStream(lines(init({}), result), []).isolation, "unknown");
  assert.equal(parseStream(lines(result), []).isolation, "unknown");
});

test("missing_result_line_or_an_error_result_sets_error", () => {
  assert.match(parseStream(lines(init({ skills: [], plugins: [], mcp_servers: [] })), []).error, /no result/);
  const failed = parseStream(lines({ ...result, subtype: "error_max_turns", is_error: true }), []);
  assert.equal(failed.error, "error_max_turns");
  assert.equal(failed.turns, 7);
  assert.match(parseStream("not json\n", []).error, /no result/);
});
