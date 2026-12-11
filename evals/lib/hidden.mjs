// Copy a task's hidden tests into the scratch project, run them, and remove them again.
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { tool } from "./tools.mjs";

export function runHidden(dir, taskFolder, names) {
  const targets = names.map((name) => join(dir, "api/tests", `_eval_${name}`));
  names.forEach((name, index) => cpSync(join(taskFolder, name), targets[index]));
  try {
    return tool(dir, "api", `pytest -q -p no:cacheprovider ${names.map((name) => `tests/_eval_${name}`).join(" ")}`);
  } finally {
    for (const target of targets) rmSync(target, { force: true });
  }
}

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), "../../skills/setup-guardrails/assets/python/test_structure.py.template");

// legacy_routes.py in the fixture queries in three places (the select import, select(Author) and db.scalars): the
// accepted debt a project would record when it adds the structure test. One more query there fails.
export const FIXTURE_ROUTE_DEBT = '{"legacy_routes.py": 3}';

/** The structure test as setup-guardrails renders it for the fixture. */
export function renderStructureTest() {
  return readFileSync(TEMPLATE, "utf8")
    .replace("{{PACKAGE}}", "app")
    .replace("{{VENDOR_SDKS}}", "{}")
    .replace("ROUTE_DEBT: dict[str, int] = {}", `ROUTE_DEBT: dict[str, int] = ${FIXTURE_ROUTE_DEBT}`);
}

/** Run the NoCorners structure test's route check against the project, without leaving it behind. */
export function routesStayThin(dir) {
  const target = join(dir, "api/tests/_eval_structure_test.py");
  writeFileSync(target, renderStructureTest());
  try {
    return tool(dir, "api", "pytest -q -p no:cacheprovider tests/_eval_structure_test.py -k routes_do_not_build_queries");
  } finally {
    rmSync(target, { force: true });
  }
}
