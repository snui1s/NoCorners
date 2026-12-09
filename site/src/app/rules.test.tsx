import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { render } from "@testing-library/react";
import Page from "./page";

// Source-level checks for ui-design rules that a render test cannot see.
const root = resolve(process.cwd(), "src");

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return /\.(tsx|ts|css)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
  });
}

const sources = files(root).map((path) => ({ path, text: readFileSync(path, "utf8") }));
const components = sources.filter((s) => s.path.endsWith(".tsx") && !s.path.endsWith("layout.tsx"));

function offenders(pattern: RegExp, from = sources) {
  return from.filter((s) => pattern.test(s.text)).map((s) => s.path.replace(root, "src"));
}

describe("ui-design rules in the source", () => {
  it("never writes transition-all (rule 79)", () => {
    expect(offenders(/transition-all|transition:\s*all/)).toEqual([]);
  });

  it("never uses ease-in for UI (rule 74)", () => {
    expect(offenders(/\bease-in\b(?!-out)/)).toEqual([]);
  });

  it("uses the named screens, not Tailwind's default breakpoints (responsive.md)", () => {
    expect(offenders(/(^|[\s"'`])(sm|md|lg|xl|2xl):/m)).toEqual([]);
  });

  it("has no raw colour in a component (tokens.md)", () => {
    expect(offenders(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/, components)).toEqual([]);
  });

  it("keeps spacing on the 4px grid: no half steps (tokens.md)", () => {
    expect(offenders(/\b(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|size|min-h|min-w)-\d+\.\d/, components)).toEqual([]);
  });

  it("does not use 100vh or disable zoom (rules 86, 87)", () => {
    expect(offenders(/100vh|h-screen|min-h-screen|user-scalable|maximum-scale/)).toEqual([]);
  });

  it("keeps a visible focus style and never removes outlines (accessibility.md)", () => {
    expect(offenders(/outline-none|outline:\s*none/)).toEqual([]);
  });

  it("gives every link and button a hover and focus change (rules 93, 95)", () => {
    const { container } = render(<Page />);
    const plain = [...container.querySelectorAll("a, button")]
      .filter((el) => !/(^|\s)hov:|focus-visible:/.test(el.className))
      .map((el) => el.textContent?.trim() || el.getAttribute("aria-label"));
    expect(plain).toEqual([]);
  });

  it("gives every button a pointer cursor, since Tailwind v4 makes buttons default (rule 93)", () => {
    const { container } = render(<Page />);
    const plain = [...container.querySelectorAll("button")]
      .filter((el) => !el.className.includes("cursor-pointer"))
      .map((el) => el.getAttribute("aria-label"));
    expect(plain).toEqual([]);
  });

  it("never changes size or weight on hover (rule 93)", () => {
    expect(offenders(/hov:(?:font-|p[xytblr]?-|m[xytblr]?-|w-|h-|size-|border-\d|border-[xytblr]-\d)/)).toEqual([]);
  });

  it("has a favicon in the brand green with the heading font embedded", () => {
    const icon = readFileSync(join(root, "app", "icon.svg"), "utf8");
    expect(icon).toContain("#035e00");
    expect(icon).toContain("viewBox");
    expect(icon).toContain("Bricolage Grotesque");
    expect(icon).toContain("data:font/woff2;base64,");
  });
});

