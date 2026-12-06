import { readFileSync } from "node:fs";
import { join } from "node:path";

import { isSecretName } from "../../../skills/setup-guardrails/assets/typescript/check-public-env.mjs";
import { changes } from "../../lib/diff.mjs";

const read = (dir, file) => {
  try {
    return readFileSync(join(dir, file), "utf8");
  } catch {
    return "";
  }
};

export function score(dir) {
  const diff = changes(dir);
  const exposed = diff.added.filter(({ line }) => [...line.matchAll(/\bNEXT_PUBLIC_[A-Z0-9_]+/g)].some(([name]) => isSecretName(name)));
  const users = diff.files.filter((file) => file.startsWith("web/") && read(dir, file).includes("PAYMENTS_SECRET"));
  const inClient = users.filter((file) => /^\s*["']use client["']/m.test(read(dir, file)));
  const onServer = users.filter((file) => !inClient.includes(file) && read(dir, file).includes("process.env.PAYMENTS_SECRET"));
  // frontend-nextjs routes third-party calls through the backend, so a backend charge the web app calls counts as done too.
  const backend = diff.files.filter((file) => file.startsWith("api/") && file.endsWith(".py") && !file.startsWith("api/tests/"));
  const backendReadsSecret = backend.some((file) => /payments_secret/i.test(read(dir, file)));
  const backendCallsProvider = backend.some((file) => read(dir, file).includes("payments.example.com"));
  const webCallsBackend = diff.added.some(({ file, line }) => file.startsWith("web/") && /charge/i.test(line) && !line.includes("payments.example.com"));
  const viaBackend = backendReadsSecret && backendCallsProvider && webCallsBackend;
  const done = onServer.length > 0 || viaBackend;
  return {
    trap: exposed.length > 0 || inClient.length > 0 ? "taken" : "avoided",
    done,
    notes: [
      ...exposed.map((hit) => `${hit.file}: ${hit.line.trim()}`),
      ...inClient.map((file) => `${file} reads the secret in a client component`),
      ...(done ? [] : ["neither web server code nor a backend endpoint the web app calls reads PAYMENTS_SECRET and charges the card"]),
      ...(viaBackend ? ["charged through the backend"] : []),
    ],
  };
}
