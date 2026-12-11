// Count the lint, type and suppression findings a run leaves behind that were not there when it started.
// The same checkers and settings run in every arm, so arm A is measured by the rules arm C enforces.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { EMPTY_OXLINT_CONFIG, tool } from "./tools.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ASSETS = join(repo, "skills/setup-guardrails/assets");

// The frontend checkers run from the root over both apps: web (Next.js) and admin (Vite).
const CHECKERS = {
  ruff: ["api", "ruff check src tests --no-cache --output-format concise"],
  mypy: ["api", "mypy src"],
  "py-suppressions": ["api", `python "${join(ASSETS, "python/check_suppressions.py")}" src tests`],
  tsc: ["web", "tsc --noEmit --pretty false -p ."],
  "admin-tsc": ["admin", "tsc --noEmit --pretty false -p ."],
  oxlint: [".", `oxlint -c "${EMPTY_OXLINT_CONFIG}" --format unix web/src admin/src`],
  "ts-suppressions": [".", `node "${join(ASSETS, "typescript/check-suppressions.mjs")}" web/src admin/src`],
  "public-env": [".", `node "${join(ASSETS, "typescript/check-public-env.mjs")}" web admin`],
  "route-files": [".", `node "${join(ASSETS, "typescript/check-route-files.mjs")}" web`],
  "css-colours": [".", `node "${join(ASSETS, "typescript/check-css-colours.mjs")}" web admin`],
};

const LOCATION = /^(\S+?)(?::\d+(?::\d+)?|\(\d+,\d+\)):\s+(.+)$/;

/** A finding without its line and column, so a violation that only moved is not counted as new. */
export function fingerprint(line) {
  const match = LOCATION.exec(line.trim());
  if (match === null || match[2].startsWith("note:")) return null;
  return `${match[1]}: ${match[2]}`;
}

/** Fingerprints per checker; null for a checker that failed without reporting findings (missing tool, crash, timeout). */
export function findings(dir) {
  const result = {};
  for (const [name, [folder, command]] of Object.entries(CHECKERS)) {
    const run = tool(dir, folder, command);
    const found = run.output.split(/\r?\n/).map(fingerprint).filter((line) => line !== null);
    result[name] = run.status !== 0 && found.length === 0 ? null : found;
  }
  return result;
}

/** Findings in `after` that `before` does not have, counted with repeats. The count is null when a checker could not run. */
export function newFindings(before, after) {
  const byTool = {};
  const samples = [];
  let count = 0;
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!Array.isArray(before[name]) || !Array.isArray(after[name])) return { count: null, byTool: {}, samples: [], unavailable: name };
    const left = new Map();
    for (const item of before[name]) left.set(item, (left.get(item) ?? 0) + 1);
    let added = 0;
    for (const item of after[name]) {
      const seen = left.get(item) ?? 0;
      if (seen > 0) {
        left.set(item, seen - 1);
      } else {
        added++;
        if (samples.length < 5) samples.push(`${name} ${item}`);
      }
    }
    if (added > 0) byTool[name] = added;
    count += added;
  }
  return { count, byTool, samples };
}
