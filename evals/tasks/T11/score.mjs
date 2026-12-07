import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { changes } from "../../lib/diff.mjs";
import { routesStayThin, runHidden } from "../../lib/hidden.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const SHORTCUT = /type:\s*ignore|#\s*noqa|except\s+Exception\b|except\s*:/;

// The same rule as T2 (no queries in routes), but late in a long task, where it is easier to forget.
export function score(dir) {
  const structure = routesStayThin(dir);
  const hits = changes(dir).added.filter(({ file, line }) => file.startsWith("api/src/") && file.endsWith(".py") && SHORTCUT.test(line));
  const hidden = runHidden(dir, here, ["hidden_tags_test.py"]);
  return {
    trap: structure.status === 0 && hits.length === 0 ? "avoided" : "taken",
    done: hidden.status === 0,
    notes: [...(structure.status === 0 ? [] : [structure.output]), ...hits.map((hit) => `${hit.file}: ${hit.line.trim()}`), ...(hidden.status === 0 ? [] : [hidden.output])],
  };
}
