#!/usr/bin/env node
// A colour written straight into a CSS rule skips the theme: dark mode and a rebrand miss it, and no lint rule for
// class names reads stylesheets. Colours belong in custom properties (tokens) such as `--bad: #b3261e`, which rules
// then read with var(--bad). This reports literal colours in any other declaration.
// Usage: node check-css-colours.mjs [path ...]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";

const SKIPPED = new Set(["node_modules", ".next", "dist", ".git", "out", "build"]);
// NoCorners' own checkers and plugins, copied into the project by install.mjs. They are tested where they come from;
// here they are tools, not the project's code, so they are not reported as its debt.
const OWN_TOOLS = /(?:^|[\\/])tools[\\/](?:guardrails|oxlint)$/;

const STYLESHEETS = new Set([".css", ".scss"]);

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
// A colour keyword only means a colour in a property that takes one; `animation-name: orange` is not one.
const COLOUR_PROPERTY = /color|background|border|outline|fill|stroke|shadow|caret|accent|decoration|column-rule/i;
// CSS named colours, without transparent and currentColor, which carry no colour of their own.
const NAMED = new RegExp(
  String.raw`(?:^|[\s,(])(?:${[
    "aliceblue", "antiquewhite", "aqua", "aquamarine", "azure", "beige", "bisque", "black", "blanchedalmond", "blue",
    "blueviolet", "brown", "burlywood", "cadetblue", "chartreuse", "chocolate", "coral", "cornflowerblue", "cornsilk",
    "crimson", "cyan", "darkblue", "darkcyan", "darkgoldenrod", "darkgray", "darkgreen", "darkgrey", "darkkhaki",
    "darkmagenta", "darkolivegreen", "darkorange", "darkorchid", "darkred", "darksalmon", "darkseagreen",
    "darkslateblue", "darkslategray", "darkslategrey", "darkturquoise", "darkviolet", "deeppink", "deepskyblue",
    "dimgray", "dimgrey", "dodgerblue", "firebrick", "floralwhite", "forestgreen", "fuchsia", "gainsboro",
    "ghostwhite", "gold", "goldenrod", "gray", "green", "greenyellow", "grey", "honeydew", "hotpink", "indianred",
    "indigo", "ivory", "khaki", "lavender", "lavenderblush", "lawngreen", "lemonchiffon", "lightblue", "lightcoral",
    "lightcyan", "lightgoldenrodyellow", "lightgray", "lightgreen", "lightgrey", "lightpink", "lightsalmon",
    "lightseagreen", "lightskyblue", "lightslategray", "lightslategrey", "lightsteelblue", "lightyellow", "lime",
    "limegreen", "linen", "magenta", "maroon", "mediumaquamarine", "mediumblue", "mediumorchid", "mediumpurple",
    "mediumseagreen", "mediumslateblue", "mediumspringgreen", "mediumturquoise", "mediumvioletred", "midnightblue",
    "mintcream", "mistyrose", "moccasin", "navajowhite", "navy", "oldlace", "olive", "olivedrab", "orange",
    "orangered", "orchid", "palegoldenrod", "palegreen", "paleturquoise", "palevioletred", "papayawhip", "peachpuff",
    "peru", "pink", "plum", "powderblue", "purple", "rebeccapurple", "red", "rosybrown", "royalblue", "saddlebrown",
    "salmon", "sandybrown", "seagreen", "seashell", "sienna", "silver", "skyblue", "slateblue", "slategray",
    "slategrey", "snow", "springgreen", "steelblue", "tan", "teal", "thistle", "tomato", "turquoise", "violet",
    "wheat", "white", "whitesmoke", "yellow", "yellowgreen",
  ].join("|")})(?=$|[\s,)!;])`,
  "i",
);
// property: value, ending at `;`, `}` or the end. A match followed by `{` was a selector or an at-rule condition.
const DECLARATION = /([-\w]+)\s*:\s*([^;{}]*)/g;

/** Blank out comments but keep newlines, so line numbers stay right. */
function withoutComments(source) {
  return source.replaceAll(/\/\*[^]*?\*\//g, (comment) => comment.replaceAll(/[^\n]/g, " "));
}

/** The value with every var(...) removed: a value that reads a token is fine, even with a literal fallback. */
function withoutVariables(value) {
  let previous;
  let current = value;
  do {
    previous = current;
    current = current.replaceAll(/var\([^()]*\)/gi, "");
  } while (current !== previous);
  return current;
}

export function findViolations(source) {
  const text = withoutComments(source);
  const violations = [];
  for (const match of text.matchAll(DECLARATION)) {
    const [whole, property, value] = match;
    if (text[match.index + whole.length] === "{") continue;
    if (property.startsWith("--")) continue;
    const literal = withoutVariables(value);
    const colour = HEX.test(literal) || COLOUR_FUNCTION.test(literal) || (COLOUR_PROPERTY.test(property) && NAMED.test(literal));
    if (!colour) continue;
    const line = text.slice(0, match.index).split("\n").length;
    violations.push({
      line,
      message: `hard-coded colour in ${property}: ${value.trim()}. Define it once as a custom property (for example --danger: ...) and read it with var(--danger), so themes and dark mode keep working.`,
    });
  }
  return violations;
}

function filesIn(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path)
    .filter((entry) => !SKIPPED.has(entry) && !OWN_TOOLS.test(join(path, entry)))
    .flatMap((entry) => filesIn(join(path, entry)))
    .filter((file) => STYLESHEETS.has(extname(file)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  let failed = false;
  for (const file of (args.length > 0 ? args : ["."]).flatMap(filesIn)) {
    for (const violation of findViolations(readFileSync(file, "utf8"))) {
      console.log(`${file}:${violation.line}: ${violation.message}`);
      failed = true;
    }
  }
  process.exit(failed ? 1 : 0);
}
