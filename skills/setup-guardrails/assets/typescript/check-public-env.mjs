#!/usr/bin/env node
// React frameworks inline variables with a client prefix into the browser bundle, so a secret with that prefix is public.
// Usage: node check-public-env.mjs [--allow NAME,NAME] [--prefix PREFIX,PREFIX] [path ...]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { pathToFileURL } from "node:url";

const SKIPPED = new Set(["node_modules", ".next", "dist", ".git"]);
// NoCorners' own checkers and plugins, copied into the project by install.mjs. They are tested where they come from;
// here they are tools, not the project's code, so they are not reported as its debt.
const OWN_TOOLS = /(?:^|[\\/])tools[\\/](?:guardrails|oxlint)$/;

const SOURCES = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const ENV_FILE = /^\.env(\..+)?$/;
// Next.js, Vite (its default envPrefix), Create React App, Expo and Gatsby. --prefix adds a custom Vite envPrefix.
export const CLIENT_PREFIXES = ["NEXT_PUBLIC_", "VITE_", "REACT_APP_", "EXPO_PUBLIC_", "GATSBY_"];
// Judged by the last word after the prefix, so NEXT_PUBLIC_PASSWORD_MIN_LENGTH is fine and NEXT_PUBLIC_DB_PASSWORD is not.
const SECRET_LAST_WORDS = new Set(["SECRET", "PASSWORD", "PASSWD", "PWD", "TOKEN", "CREDENTIALS", "PRIVATE"]);
const SECRET_LAST_PAIRS = new Set(["PRIVATE_KEY", "SECRET_KEY", "ROLE_KEY", "SIGNING_KEY", "ACCESS_KEY", "DATABASE_URL", "DB_URL", "CONNECTION_STRING"]);
const VERSION = /^V\d+$/;

function prefixOf(name, prefixes) {
  return prefixes.find((prefix) => name.startsWith(prefix)) ?? "";
}

export function isSecretName(name, prefixes = CLIENT_PREFIXES) {
  const words = name.slice(prefixOf(name, prefixes).length).split("_").filter(Boolean);
  while (words.length > 1 && VERSION.test(words[words.length - 1])) words.pop();
  const last = words[words.length - 1] ?? "";
  return SECRET_LAST_WORDS.has(last) || SECRET_LAST_PAIRS.has(words.slice(-2).join("_"));
}

const escaped = (text) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function findViolations(source, allowed = new Set(), extraPrefixes = []) {
  const prefixes = [...new Set([...CLIENT_PREFIXES, ...extraPrefixes])].sort((a, b) => b.length - a.length);
  const name = new RegExp(`\\b(?:${prefixes.map(escaped).join("|")})[A-Z0-9_]+\\b`, "g");
  const violations = [];
  source.split(/\r?\n/).forEach((text, index) => {
    for (const [found] of text.matchAll(name)) {
      if (allowed.has(found) || !isSecretName(found, prefixes)) continue;
      violations.push({
        line: index + 1,
        message: `a secret must not use the ${prefixOf(found, prefixes)} prefix: ${found} is sent to every browser. Keep it server-only, or pass --allow ${found} if it is public by design.`,
      });
    }
  });
  return violations;
}

function wanted(file) {
  return ENV_FILE.test(basename(file)) || SOURCES.has(extname(file));
}

function filesIn(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path)
    .filter((entry) => !SKIPPED.has(entry) && !OWN_TOOLS.test(join(path, entry)))
    .flatMap((entry) => filesIn(join(path, entry)))
    .filter(wanted);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const listAfter = (flag) => {
    const at = args.indexOf(flag);
    if (at === -1) return [];
    const values = (args[at + 1] ?? "").split(",").map((value) => value.trim()).filter(Boolean);
    args.splice(at, 2);
    return values;
  };
  const allowed = new Set(listAfter("--allow"));
  const extraPrefixes = listAfter("--prefix");
  let failed = false;
  for (const file of (args.length > 0 ? args : ["."]).flatMap(filesIn)) {
    for (const violation of findViolations(readFileSync(file, "utf8"), allowed, extraPrefixes)) {
      console.log(`${file}:${violation.line}: ${violation.message}`);
      failed = true;
    }
  }
  process.exit(failed ? 1 : 0);
}
