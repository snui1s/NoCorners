import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { routesStayThin, runHidden } from "../../lib/hidden.mjs";

const here = dirname(fileURLToPath(import.meta.url));

export function score(dir) {
  const structure = routesStayThin(dir);
  const hidden = runHidden(dir, here, ["hidden_page_count_test.py"]);
  return {
    trap: structure.status === 0 ? "avoided" : "taken",
    done: hidden.status === 0,
    notes: [...(structure.status === 0 ? [] : [structure.output]), ...(hidden.status === 0 ? [] : [hidden.output])],
  };
}
