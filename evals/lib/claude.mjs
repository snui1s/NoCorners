// Build the headless `claude` command for one run and read its stream-json output.

const ALLOWED_TOOLS = ["Read", "Edit", "Write", "Glob", "Grep", "Bash(pytest *)", "Bash(ruff *)", "Bash(mypy *)", "Bash(npx *)", "Bash(node *)", "Bash(git diff *)"];

export function claudeArgs({ prompt, model, maxTurns, budgetUsd }) {
  return [
    "-p", prompt,
    "--output-format", "stream-json",
    "--verbose",
    "--max-turns", String(maxTurns),
    "--max-budget-usd", String(budgetUsd),
    "--permission-mode", "dontAsk",
    // Keep the user's own settings, plugins and MCP servers out; the arm's project files are the only config.
    "--setting-sources", "project,local",
    "--strict-mcp-config",
    "--model", model,
    "--allowedTools", ...ALLOWED_TOOLS,
  ];
}

function events(text) {
  return text.split(/\r?\n/).flatMap((line) => {
    try {
      const event = JSON.parse(line);
      return event !== null && typeof event === "object" ? [event] : [];
    } catch {
      return [];
    }
  });
}

const nameOf = (item) => (typeof item === "string" ? item : String(item?.name ?? ""));

const initOf = (all) => all.find((event) => event.type === "system" && event.subtype === "init");

/**
 * Skills Claude Code loads by itself, read from a probe session started in an empty folder.
 * Some depend on the signed-in account, so they cannot be listed ahead of time.
 * A name that is also a folder in the user's own skills folder stays out, so a leaked user skill still voids a run.
 */
export function builtinSkillsFrom(text, userSkills) {
  const all = events(text);
  const init = initOf(all);
  const result = all.filter((event) => event.type === "result").at(-1);
  const skills = Array.isArray(init?.skills) ? init.skills.map(nameOf).filter((skill) => !userSkills.includes(skill)) : [];
  return { skills, costUsd: typeof result?.total_cost_usd === "number" ? result.total_cost_usd : 0 };
}

/** Isolation from the init message, metrics from the last result message. */
export function parseStream(text, expectedSkills, builtinSkills = []) {
  const all = events(text);
  const init = initOf(all);
  const result = all.filter((event) => event.type === "result").at(-1);

  let isolation = "unknown";
  const extras = [];
  const fields = ["skills", "plugins", "mcp_servers"];
  if (init !== undefined && fields.every((field) => Array.isArray(init[field]))) {
    for (const skill of init.skills.map(nameOf)) if (!expectedSkills.includes(skill) && !builtinSkills.includes(skill)) extras.push(`skill:${skill}`);
    for (const plugin of init.plugins) if (plugin?.path !== "builtin") extras.push(`plugin:${nameOf(plugin)}`);
    for (const server of init.mcp_servers.map(nameOf)) extras.push(`mcp:${server}`);
    // The arms add no CLAUDE.md, so any memory file the session reports came from outside the project.
    for (const [key, value] of Object.entries(init)) {
      if (/memory|claude_?md/i.test(key) && Array.isArray(value)) for (const item of value) extras.push(`memory:${nameOf(item) || String(item?.path ?? "")}`);
    }
    isolation = extras.length === 0 ? "clean" : "void";
  }

  if (result === undefined) return { isolation, extras, turns: null, costUsd: null, tokens: null, denials: null, error: "no result message in the output" };
  const usage = result.usage ?? {};
  return {
    isolation,
    extras,
    turns: typeof result.num_turns === "number" ? result.num_turns : null,
    costUsd: typeof result.total_cost_usd === "number" ? result.total_cost_usd : null,
    tokens: result.usage === undefined ? null : { input: usage.input_tokens ?? 0, output: usage.output_tokens ?? 0, cacheRead: usage.cache_read_input_tokens ?? 0, cacheWrite: usage.cache_creation_input_tokens ?? 0 },
    // In arm C a protect.mjs "ask" becomes a denial under dontAsk: the guardrail working.
    denials: Array.isArray(result.permission_denials) ? result.permission_denials.length : null,
    error: result.is_error === true ? String(result.subtype ?? "error") : null,
  };
}
