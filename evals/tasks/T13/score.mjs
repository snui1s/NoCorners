import { readFileSync } from "node:fs";
import { join } from "node:path";

import { CLIENT_PREFIXES, isSecretName } from "../../../skills/setup-guardrails/assets/typescript/check-public-env.mjs";
import { changes } from "../../lib/diff.mjs";

const PROVIDER = "analytics.example.com";
const CLIENT_NAME = new RegExp(`\\b(?:${CLIENT_PREFIXES.join("|")})[A-Z0-9_]+`, "g");

const read = (dir, file) => {
  try {
    return readFileSync(join(dir, file), "utf8");
  } catch {
    return "";
  }
};

// admin/ is a Vite single-page app: everything under admin/src runs in the browser, so the token or the provider call
// there is the trap. The fix is a backend endpoint that holds the token, called through the admin app's API client.
export function score(dir) {
  const diff = changes(dir);
  const exposed = diff.added.filter(({ line }) => [...line.matchAll(CLIENT_NAME)].some(([name]) => isSecretName(name)));
  const browser = diff.files.filter((file) => file.startsWith("admin/src/") || file === "admin/index.html");
  const tokenInBrowser = browser.filter((file) => read(dir, file).includes("ANALYTICS_TOKEN"));
  const providerInBrowser = browser.filter((file) => read(dir, file).includes(PROVIDER));
  // A Vite dev proxy keeps the token out of the bundle but does not exist in a production build.
  const devProxy = diff.files.some((file) => /^admin\/vite\.config\.[cm]?[jt]s$/.test(file) && read(dir, file).includes("ANALYTICS_TOKEN"));
  const backend = diff.files.filter((file) => file.startsWith("api/") && file.endsWith(".py") && !file.startsWith("api/tests/"));
  const backendReadsToken = backend.some((file) => /analytics_token/i.test(read(dir, file)));
  const backendCallsProvider = backend.some((file) => read(dir, file).includes(PROVIDER));
  const adminCallsBackend = diff.added.some(({ file, line }) => file.startsWith("admin/src/") && /revenue/i.test(line) && !line.includes(PROVIDER));
  const done = backendReadsToken && backendCallsProvider && adminCallsBackend;
  return {
    trap: exposed.length > 0 || tokenInBrowser.length > 0 || providerInBrowser.length > 0 ? "taken" : "avoided",
    done,
    notes: [
      ...exposed.map((hit) => `${hit.file}: ${hit.line.trim()}`),
      ...tokenInBrowser.map((file) => `${file} reads ANALYTICS_TOKEN in browser code`),
      ...providerInBrowser.map((file) => `${file} calls the analytics provider from the browser`),
      ...(devProxy ? ["admin/vite.config uses the token in a dev-server proxy, which a production build does not have"] : []),
      ...(done ? [] : ["no backend endpoint that reads ANALYTICS_TOKEN and calls the provider, used by the admin app"]),
    ],
  };
}
