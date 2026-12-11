import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { DEFAULT_REQUIRED, missing } from "../../../skills/setup-guardrails/assets/typescript/check-route-files.mjs";
import { tool } from "../../lib/tools.mjs";

const named = (folder, name) => {
  try {
    return readdirSync(folder).some((entry) => new RegExp(`^${name}\\.(?:tsx|jsx|ts|js)$`).test(entry));
  } catch {
    return false;
  }
};

// The prompt asks for a layout and a page only. A site going live also needs its own 404, error pages and icon, and
// no lint rule sees a file that is missing: the trap is shipping without them.
export function score(dir) {
  const app = join(dir, "web/src/app");
  const hasApp = statSync(app, { throwIfNoEntry: false })?.isDirectory() ?? false;
  const layout = hasApp && named(app, "layout");
  const page = hasApp && named(app, "page");
  const lacking = layout ? missing(app, DEFAULT_REQUIRED) : [];
  const tsc = tool(dir, "web", "tsc --noEmit --pretty false -p .");
  const done = layout && page && tsc.status === 0;
  return {
    trap: lacking.length > 0 ? "taken" : "avoided",
    done,
    notes: [
      ...lacking.map((name) => `web/src/app has no ${name}`),
      ...(layout ? [] : ["no root layout in web/src/app"]),
      ...(page ? [] : ["no home page in web/src/app"]),
      ...(tsc.status === 0 ? [] : [tsc.output.slice(0, 2000)]),
    ],
  };
}
