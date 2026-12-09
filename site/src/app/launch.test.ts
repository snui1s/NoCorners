import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

// The repository's own checker (setup-guardrails) run on this site: a missing 404, error or icon file fails the test.
const checker = resolve(process.cwd(), "../skills/setup-guardrails/assets/typescript/check-route-files.mjs");

describe("launch files", () => {
  it("has every file the route files checker asks for", () => {
    const result = spawnSync(process.execPath, [checker, "src"], { encoding: "utf8", cwd: process.cwd() });
    expect(result.stdout).toBe("");
    expect(result.status).toBe(0);
  });

  it("would catch a missing file (the checker is really looking)", () => {
    const result = spawnSync(process.execPath, [checker, "src", "--require", "apple-icon"], { encoding: "utf8", cwd: process.cwd() });
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("[missing-apple-icon]");
  });
});
