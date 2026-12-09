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
