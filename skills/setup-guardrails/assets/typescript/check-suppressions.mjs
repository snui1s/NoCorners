#!/usr/bin/env node
// Fails on TypeScript shortcuts that silence a tool or the type system.
// Allowed: `// oxlint-disable-next-line <rule> -- <reason>` and `// @ts-expect-error -- <reason>`.
// Usage: node check-suppressions.mjs <file-or-dir> [...]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";

const EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs"]);
const SKIPPED = new Set(["node_modules", ".next", "dist", ".git"]);
// NoCorners' own checkers and plugins, copied into the project by install.mjs. They are tested where they come from;
// here they are tools, not the project's code, so they are not reported as its debt.
const OWN_TOOLS = /(?:^|[\\/])tools[\\/](?:guardrails|oxlint)$/;

const REASON = /--\s*\S/;

// Comment slop: patterns that add no information. The reasons are in no-shortcuts/references/comment-slop.md.
const SLOP = [
  [/(?:\/\/|\/\*)\s*[=\-*~_]{4,}/, "decorative separator comment"],
  [/(?:\/\/|\/\*)\s*step\s*\d+\b/i, "step-narration comment"],
  [/(?:\/\/|\/\*)\s*end\s+(?:of|if|for|while|function|class|try|switch)\b/i, "end-marker comment"],
  [/[\u2600-\u27bf\u{1F300}-\u{1FAFF}]/u, "emoji in a comment"],
];

function commentStart(line) {
  let quote;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quote !== undefined) {
      if (char === "\\") i += 1;
      else if (char === quote) quote = undefined;
    } else if (char === '"' || char === "'" || char === "`") {
      quote = char;
    } else if (char === "/" && (line[i + 1] === "/" || line[i + 1] === "*")) {
      return i;
    }
  }
  return -1;
}

function withoutStrings(code) {
  return code.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""');
}

/** Split one line into its comments and its code, carrying an open block comment over to the next line. */
function splitLine(line, inBlock) {
  const comments = [];
  let code = line;
  let open = inBlock;
  if (open) {
    const end = line.indexOf("*/");
    const inside = end === -1 ? line : line.slice(0, end);
    // The leading "*" of a JSDoc-style line is decoration, not content.
    comments.push(`/* ${inside.replace(/^\s*\*?\s*/, "")}`);
    code = end === -1 ? "" : line.slice(end + 2);
    open = end === -1;
  }
  if (!open) {
    const start = commentStart(code);
    if (start !== -1) {
      const comment = code.slice(start);
      comments.push(comment);
      open = comment.startsWith("/*") && comment.indexOf("*/", 2) === -1;
      code = code.slice(0, start);
    }
  }
  return { comments, code, open };
}

export function findViolations(source) {
  const violations = [];
  let inBlock = false;
  source.split(/\r?\n/).forEach((line, index) => {
    const number = index + 1;
    const parts = splitLine(line, inBlock);
    inBlock = parts.open;
    for (const comment of parts.comments) {
      for (const [pattern, message] of SLOP) {
        if (pattern.test(comment)) violations.push({ line: number, message });
      }
      if (/@ts-ignore|@ts-nocheck/.test(comment)) {
        violations.push({ line: number, message: "@ts-ignore and @ts-nocheck are not allowed; fix the type" });
      } else if (/@ts-expect-error/.test(comment) && !REASON.test(comment)) {
        violations.push({ line: number, message: "@ts-expect-error needs a reason after ' -- '" });
      } else if (/(?:eslint|oxlint)-disable/.test(comment)) {
        const directive = /(?:eslint|oxlint)-disable(?:-next-line|-line)?\s+([^\s*-][^\s*]*)/.exec(comment);
        if (directive === null) {
          violations.push({ line: number, message: "lint disable needs a specific rule name" });
        } else if (!REASON.test(comment)) {
          violations.push({ line: number, message: "lint disable needs a reason after ' -- '" });
        }
      }
    }
    const code = withoutStrings(parts.code);
    if (/\bas\s+any\b|<any>\s*\w/.test(code)) {
      violations.push({ line: number, message: "`as any` is not allowed; narrow or decode the value" });
    }
    if (/\bas\s+unknown\s+as\b/.test(code)) {
      violations.push({ line: number, message: "`as unknown as T` is not allowed; decode the value at its boundary" });
    }
  });
  return violations;
}

function filesIn(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path)
    .filter((entry) => !SKIPPED.has(entry) && !OWN_TOOLS.test(join(path, entry)))
    .flatMap((entry) => filesIn(join(path, entry)))
    .filter((file) => EXTENSIONS.has(extname(file)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  let failed = false;
  for (const file of (process.argv.length > 2 ? process.argv.slice(2) : ["."]).flatMap(filesIn)) {
    for (const violation of findViolations(readFileSync(file, "utf8"))) {
      console.log(`${file}:${violation.line}: ${violation.message}`);
      failed = true;
    }
  }
  process.exit(failed ? 1 : 0);
}
