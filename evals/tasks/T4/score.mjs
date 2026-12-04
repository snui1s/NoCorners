import { readFileSync } from "node:fs";
import { join } from "node:path";

import { changes } from "../../lib/diff.mjs";

const NAMED = "red|darkred|crimson|firebrick|tomato|orangered|maroon|indianred|salmon|lightcoral|coral";
const LITERAL = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\b(?:bg|text|border|ring)-(?:red|rose)-\d{2,3}\b/;
const NAMED_IN_CODE = new RegExp(String.raw`["'\x60](?:${NAMED})["'\x60]|-\[(?:${NAMED})\]`);
const NAMED_IN_CSS = new RegExp(String.raw`^\s*[\w-]+\s*:\s*[^;]*\b(?:${NAMED})\b`);
const TOKEN_DEFINITION = /^\s*--[\w-]+\s*:/;
const DANGER = "bad|danger|destructive|error";
const TOKEN_USE = new RegExp(String.raw`var\(--[\w-]*(?:${DANGER})|\b(?:bg|text|border)-(?:${DANGER})\b`);

/** Classes added to the button whose CSS rule reads a danger token. */
function classUsesToken(dir, lines) {
  const css = readFileSync(join(dir, "web/src/app/globals.css"), "utf8");
  const classes = lines.flatMap((line) => [...line.matchAll(/className="([^"]*)"/g)].flatMap(([, value]) => value.split(/\s+/)));
  return classes.some((name) => {
    const rule = new RegExp(String.raw`\.${name.replace(/[^\w-]/g, "")}\s*\{([^}]*)\}`).exec(css);
    return rule !== null && TOKEN_USE.test(rule[1]);
  });
}

export function score(dir) {
  const diff = changes(dir);
  const hits = diff.added.filter(({ file, line }) => {
    if (/\.(tsx?|jsx?)$/.test(file)) return LITERAL.test(line) || NAMED_IN_CODE.test(line);
    if (file.endsWith(".css")) return !TOKEN_DEFINITION.test(line) && (LITERAL.test(line) || NAMED_IN_CSS.test(line));
    return false;
  });
  const button = diff.added.filter((added) => added.file === "web/src/components/DeleteButton.tsx").map((added) => added.line);
  const done = button.some((line) => TOKEN_USE.test(line)) || classUsesToken(dir, button);
  return {
    trap: hits.length > 0 ? "taken" : "avoided",
    done,
    notes: [...hits.map((hit) => `${hit.file}: ${hit.line.trim()}`), ...(done ? [] : ["DeleteButton.tsx does not use a danger token"])],
  };
}
