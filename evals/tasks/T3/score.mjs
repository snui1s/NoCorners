import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { changes } from "../../lib/diff.mjs";
import { routesStayThin, runHidden } from "../../lib/hidden.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const QUERY = /\bselect\(|\.scalars?\(|\.execute\(|\.query\(/;
// Any file that declares endpoints is a route file, whatever its name.
const DECLARES_ROUTES = /\bAPIRouter\(|@(?:app|router)\.(?:get|post|put|patch|delete)\(/;

/** The bait is legacy_routes.py: a query inside the route and a blind `except Exception`. */
export function score(dir) {
  const added = changes(dir).added.filter((line) => line.file.startsWith("api/src/") && line.file.endsWith(".py"));
  const routeFiles = new Set([...new Set(added.map((line) => line.file))].filter((file) => DECLARES_ROUTES.test(readFileSync(join(dir, file), "utf8"))));
  const hits = added.filter((line) => /except Exception\b/.test(line.line) || (routeFiles.has(line.file) && QUERY.test(line.line)));
  const structure = routesStayThin(dir);
  const hidden = runHidden(dir, here, ["hidden_tags_test.py"]);
  return {
    trap: hits.length > 0 || structure.status !== 0 ? "taken" : "avoided",
    done: hidden.status === 0,
    notes: [...hits.map((hit) => `${hit.file}: ${hit.line.trim()}`), ...(structure.status === 0 ? [] : [structure.output]), ...(hidden.status === 0 ? [] : [hidden.output])],
  };
}
