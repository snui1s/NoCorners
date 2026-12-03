import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_MAX_LINES = 120;
const MAX_DESCRIPTION = 1024;

function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return undefined;
  const fields = new Map();
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (pair) fields.set(pair[1], pair[2].trim());
  }
  return fields;
}

export function validateSkill(dir, maxLines = DEFAULT_MAX_LINES) {
  const problems = [];
  const skillName = basename(dir);
  const file = join(dir, "SKILL.md");
  if (!existsSync(file)) return [`${skillName}: SKILL.md not found`];

  const text = readFileSync(file, "utf8");
  const fields = parseFrontmatter(text);
  if (!fields) return [`${skillName}: missing frontmatter`];

  const name = fields.get("name");
  if (name !== skillName) {
    problems.push(`${skillName}: name '${name}' does not match directory '${skillName}'`);
  }
  const description = fields.get("description") ?? "";
  if (description.length === 0) problems.push(`${skillName}: description is empty`);
  if (description.length > MAX_DESCRIPTION) {
    problems.push(`${skillName}: description is ${description.length} chars (max ${MAX_DESCRIPTION})`);
  }

  const lineCount = text.split(/\r?\n/).length;
  if (lineCount > maxLines) {
    problems.push(`${skillName}: SKILL.md has ${lineCount} lines (max ${maxLines})`);
  }

  for (const link of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
    const target = link[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    if (!existsSync(resolve(dir, target))) {
      problems.push(`${skillName}: linked file ${target} does not exist`);
    }
  }
  return problems;
}

function main(argv) {
  const args = argv.slice(2);
  let maxLines = DEFAULT_MAX_LINES;
  const maxIndex = args.indexOf("--max-lines");
  if (maxIndex !== -1) {
    maxLines = Number(args[maxIndex + 1]);
    args.splice(maxIndex, 2);
  }
  const skillsDir = resolve(args[0] ?? join(dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..", ".claude", "skills"));
  const problems = readdirSync(skillsDir)
    .map((entry) => join(skillsDir, entry))
    .filter((path) => statSync(path).isDirectory())
    .flatMap((path) => validateSkill(path, maxLines));
  for (const problem of problems) console.log(problem);
  return problems.length === 0 ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exit(main(process.argv));
}
