import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { VERSION } from "./facts";
import { RELEASES, type Release } from "./releases";

// The site's release notes are CHANGELOG.md at the repository root, item for item, so the two cannot drift.
function parseChangelog(text: string): Release[] {
  const releases: Release[] = [];
  for (const block of text.split(/^## /m).slice(1)) {
    const [heading, ...lines] = block.split("\n");
    const match = /^(\S+) \((\d{4}-\d{2}-\d{2})\)$/.exec((heading ?? "").trim());
    const [, version, date] = match ?? [];
    if (version === undefined || date === undefined) throw new Error(`unexpected release heading: ${heading}`);
    const release: Release = { version, date, summary: "", groups: [] };
    for (const line of lines) {
      if (line.startsWith("### ")) release.groups.push({ title: line.slice(4).trim(), items: [] });
      else if (line.startsWith("- ")) release.groups.at(-1)?.items.push(line.slice(2).trim());
      else if (line.trim() !== "" && release.groups.length === 0) release.summary = `${release.summary} ${line.trim()}`.trim();
    }
    releases.push(release);
  }
  return releases;
}

const changelog = readFileSync(resolve(process.cwd(), "../CHANGELOG.md"), "utf8");
const plugin = JSON.parse(readFileSync(resolve(process.cwd(), "../.claude-plugin/plugin.json"), "utf8")) as { version: string };

describe("releases", () => {
  it("are the releases in CHANGELOG.md, newest first", () => {
    expect(RELEASES).toEqual(parseChangelog(changelog));
  });

  it("the newest release, the footer and plugin.json give the same version", () => {
    expect(RELEASES[0]?.version).toBe(plugin.version);
    expect(VERSION).toBe(plugin.version);
  });
});
