import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CHECK_OUTPUT, INSTALL, LAUNCH_FILES_MISSED, RESULTS, SKILLS } from "./facts";

const readme = readFileSync(resolve(process.cwd(), "../README.md"), "utf8");

describe("facts", () => {
  it("lists eight distinct skills", () => {
    expect(SKILLS).toHaveLength(8);
    expect(new Set(SKILLS.map((s) => s.name)).size).toBe(8);
  });

  it("install commands are plugin commands", () => {
    expect(INSTALL.marketplace.startsWith("/plugin")).toBe(true);
    expect(INSTALL.plugin.startsWith("/plugin")).toBe(true);
    expect(INSTALL.zip).toBe("https://github.com/snui1s/NoCorners/archive/refs/heads/main.zip");
  });

  it("has the one-line install for other agents", () => {
    expect(INSTALL.skills).toBe("npx skills add snui1s/NoCorners");
  });

  it("run counts match the README", () => {
    expect(RESULTS.sonnet.runs).toBe(72);
    expect(RESULTS.haiku.runs).toBe(117);
    expect(readme).toContain("72 runs");
    expect(readme).toContain("117 runs");
  });

  it.each(["67%", "96%", "100%", "76%", "79%", "90%"])("README has %s", (p) => {
    expect(readme).toContain(p);
  });

  it("every percent in RESULTS appears in the README", () => {
    for (const r of [RESULTS.sonnet, RESULTS.haiku]) {
      for (const f of [r.bare, r.skills, r.guardrails]) {
        expect(readme).toContain(`${f.percent}%`);
      }
    }
  });

  it("the launch files result matches the README", () => {
    expect(LAUNCH_FILES_MISSED.withoutChecks).toBe("6 of 6");
    expect(readme).toContain("in 6 of 6 runs without the guardrails");
    expect(LAUNCH_FILES_MISSED.withChecks).toBe("0 of 3");
    expect(readme).toContain("all 3 runs added the files");
  });

  it("check output is the real checker text", () => {
    expect(CHECK_OUTPUT).toHaveLength(5);
    expect(CHECK_OUTPUT[1]).toBe("app" + String.fromCharCode(92) + "a.py:1: noqa needs a specific rule code");
    expect(CHECK_OUTPUT.join("")).toContain("app" + String.fromCharCode(92) + "a.py:3");
  });
});
