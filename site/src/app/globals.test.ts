import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");

describe("globals.css motion rules", () => {
  it("does not switch every animation off for reduced motion", () => {
    expect(css).not.toMatch(/animation:\s*none\s*!important/);
    expect(css).not.toMatch(/\*,\s*\*::before[^}]*none\s*!important/);
  });

  it("gives the entrances a reduced-motion version and an opt-in version", () => {
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("prefers-reduced-motion: no-preference");
  });

  it("keeps durations as tokens", () => {
    expect(css).toMatch(/--motion-press:\s*150ms/);
    expect(css).not.toMatch(/animation:[^;]*\b\d+ms\b/);
  });
});

/** Every block in the stylesheet as a path: `@layer base > html`. @theme, @utility and @custom-variant count as one block. */
function blocks(source: string): string[] {
  const text = source.replace(/\/\*[^]*?\*\//g, "");
  const found: string[] = [];
  const walk = (body: string, parents: string[]) => {
    let depth = 0;
    let start = 0;
    let prelude = "";
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === "{") {
        if (depth === 0) prelude = body.slice(start, i).replace(/\s+/g, " ").trim();
        if (depth === 0) start = i + 1;
        depth++;
      } else if (c === "}") {
        depth--;
        if (depth === 0) {
          const path = [...parents, prelude];
          if (/^@(layer|media)\b/.test(prelude)) walk(body.slice(start, i), path);
          else found.push(path.join(" > "));
          start = i + 1;
        }
      } else if (c === ";" && depth === 0) {
        start = i + 1;
      }
    }
  };
  walk(text, []);
  return found;
}

// ui-design: style with Tailwind utilities in the component. globals.css holds the tokens and only the few global
// rules the craft guidelines need. A new block here fails this test; if it is one of those rules, add it with the
// rule it serves.
const ALLOWED_BLOCKS = [
  "@custom-variant hov", // rules 85, 93-95: hover and focus-visible together
  "@theme", // tokens
  ":root", // motion tokens
  ":root", // colour tokens
  ':root[data-theme="light"]',
  ':root[data-theme="dark"]',
  "@layer base > html",
  "@layer base > a, button", // rule 88
  "@layer base > button", // rule 88
  "@layer base > .font-display", // rule 33: the one display weight
  "@layer base > :focus-visible", // accessibility.md: one focus style
  "@layer base > .theme-switching, .theme-switching *:not(.theme-icon)", // craft rule 7
  "@layer base > @media (prefers-reduced-motion: reduce) > html", // rule 63
  "@utility enter", // hero entrance, rules 1, 63, 65, 73
  "@utility reveal-line", // the checker output reveal, rule 73
];

describe("globals.css holds tokens and the allowed global rules only", () => {
  it("has no block outside the allowed list (style in the component with Tailwind)", () => {
    expect(blocks(css)).toEqual(ALLOWED_BLOCKS);
  });

  it("would catch a new rule (the parser really finds blocks)", () => {
    const added = `${css}\n@layer base {\n  @media (width >= 560px) {\n    html { scroll-padding-top: 3.25rem; }\n  }\n}\n`;
    expect(blocks(added)).toContain("@layer base > @media (width >= 560px) > html");
  });
});
