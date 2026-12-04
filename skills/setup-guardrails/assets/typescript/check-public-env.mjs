#!/usr/bin/env node
// Next.js inlines every NEXT_PUBLIC_ variable into the browser bundle, so a secret with that prefix is public.
// Usage: node check-public-env.mjs [--allow NAME,NAME] [path ...]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { pathToFileURL } from "node:url";

const SKIPPED = new Set(["node_modules", ".next", "dist", ".git"]);
const SOURCES = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const ENV_FILE = /^\.env(\..+)?$/;
const NAME = /\bNEXT_PUBLIC_[A-Z0-9_]+\b/g;
// Judged by the last word of the name, so NEXT_PUBLIC_PASSWORD_MIN_LENGTH is fine and NEXT_PUBLIC_DB_PASSWORD is not.
const SECRET_LAST_WORDS = new Set(["SECRET", "PASSWORD", "PASSWD", "PWD", "TOKEN", "CREDENTIALS", "PRIVATE"]);
const SECRET_LAST_PAIRS = new Set(["PRIVATE_KEY", "SECRET_KEY", "ROLE_KEY", "SIGNING_KEY", "ACCESS_KEY", "DATABASE_URL", "DB_URL", "CONNECTION_STRING"]);
const VERSION = /^V\d+$/;

export function isSecretName(name) {
  const words = name.replace(/^NEXT_PUBLIC_/, "").split("_").filter(Boolean);
  while (words.length > 1 && VERSION.test(words[words.length - 1])) words.pop();
  const last = words[words.length - 1] ?? "";
  return SECRET_LAST_WORDS.has(last) || SECRET_LAST_PAIRS.has(words.slice(-2).join("_"));
}

export function findViolations(source, allowed = new Set()) {
  const violations = [];
  source.split(/\r?\n/).forEach((text, index) => {
    for (const [name] of text.matchAll(NAME)) {
      if (allowed.has(name) || !isSecretName(name)) continue;
      violations.push({
        line: index + 1,
        message: `a secret must not use the NEXT_PUBLIC_ prefix: ${name} is sent to every browser. Keep it server-only, or pass --allow ${name} if it is public by design.`,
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
    .filter((entry) => !SKIPPED.has(entry))
    .flatMap((entry) => filesIn(join(path, entry)))
    .filter(wanted);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const flag = args.indexOf("--allow");
  const allowed = new Set(flag === -1 ? [] : (args[flag + 1] ?? "").split(",").map((name) => name.trim()).filter(Boolean));
  const paths = flag === -1 ? args : [...args.slice(0, flag), ...args.slice(flag + 2)];
  let failed = false;
  for (const file of (paths.length > 0 ? paths : ["."]).flatMap(filesIn)) {
    for (const violation of findViolations(readFileSync(file, "utf8"), allowed)) {
      console.log(`${file}:${violation.line}: ${violation.message}`);
      failed = true;
    }
  }
  process.exit(failed ? 1 : 0);
}
