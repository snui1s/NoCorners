#!/usr/bin/env node
// A Next.js app that ships without its own 404 page, error page or icon looks unfinished, and no lint rule notices a file
// that is missing. This reports the missing ones, once per app folder, against its layout file.
// Usage: node check-route-files.mjs [--require NAME,NAME] [--skip NAME,NAME] [path ...]
import { existsSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const SKIPPED = new Set(["node_modules", ".next", "dist", ".git", ".vercel", "out"]);
const named = (name, extensions = "tsx|ts|jsx|js") => new RegExp(`^${name}\\.(?:${extensions})$`);

// What each name means and why it matters. `public` is where a plain favicon.ico may live instead.
export const ITEMS = {
  "not-found": {
    files: [named("not-found")],
    advice: "add not-found.tsx so a missing page shows the site's own 404, not Next's unstyled default",
  },
  error: {
    files: [named("error")],
    advice: "add error.tsx (a client component) so an error in a page shows a message and a retry, not a blank screen",
  },
  "global-error": {
    files: [named("global-error")],
    advice: "add global-error.tsx, which replaces the root layout when the layout itself fails and must render its own <html> and <body>",
  },
  icon: {
    files: [named("icon", "svg|png|jpg|jpeg|ico|tsx|ts|jsx|js"), /^favicon\.ico$/],
    public: ["favicon.ico"],
    advice: "add an icon (icon.svg or icon.png in the app folder, or public/favicon.ico) so the browser tab has the site's own icon",
  },
  "apple-icon": {
    files: [named("apple-icon", "png|jpg|jpeg|tsx|ts|jsx|js")],
    advice: "add apple-icon.png (180x180), the icon for an iPhone home screen",
  },
  "opengraph-image": {
    files: [named("opengraph-image", "png|jpg|jpeg|gif|tsx|ts|jsx|js")],
    advice: "add opengraph-image.png (1200x630), the picture shown when the link is shared",
  },
  robots: {
    files: [named("robots", "txt|ts|js")],
    advice: "add robots.ts so search engines know what they may crawl",
  },
  sitemap: {
    files: [named("sitemap", "xml|ts|js")],
    advice: "add sitemap.ts so search engines find every page",
  },
  manifest: {
    files: [named("manifest", "json|webmanifest|ts|js")],
    advice: "add manifest.ts if the site can be installed as an app",
  },
  loading: {
    files: [named("loading")],
    advice: "add loading.tsx with a skeleton shaped like the page",
  },
};

// Checked unless skipped; the rest are opt-in with --require, because a signed-in app needs no sitemap.
export const DEFAULT_REQUIRED = ["not-found", "error", "global-error", "icon"];

const LAYOUT = /^layout\.(?:tsx|ts|jsx|js)$/;

/** Folders under `root` (up to `depth` levels) that are an App Router root: `app` or `src/app` with a layout. */
export function appFolders(root, depth = 3) {
  const found = [];
  const visit = (folder, left) => {
    if (basename(folder) === "app" && readdirSync(folder).some((entry) => LAYOUT.test(entry))) found.push(folder);
    if (left === 0) return;
    for (const entry of readdirSync(folder)) {
      if (SKIPPED.has(entry)) continue;
      const child = join(folder, entry);
      if (statSync(child).isDirectory() && !(basename(folder) === "app" && found.includes(folder))) visit(child, left - 1);
    }
  };
  if (statSync(root).isDirectory()) visit(root, depth);
  return found;
}

function projectRoot(appFolder) {
  const parent = dirname(appFolder);
  return basename(parent) === "src" ? dirname(parent) : parent;
}

/** The names in `required` that this app folder lacks. */
export function missing(appFolder, required) {
  const entries = new Set(readdirSync(appFolder));
  const publicFolder = join(projectRoot(appFolder), "public");
  return required.filter((name) => {
    const item = ITEMS[name];
    if (item === undefined) return false;
    if ([...entries].some((entry) => item.files.some((pattern) => pattern.test(entry)))) return false;
    return !(item.public ?? []).some((file) => existsSync(join(publicFolder, file)));
  });
}

export function violations(appFolder, required) {
  const layout = readdirSync(appFolder).find((entry) => LAYOUT.test(entry));
  const file = `${appFolder.split("\\").join("/")}/${layout}`;
  return missing(appFolder, required).map((name) => ({ file, line: 1, code: `missing-${name}`, message: ITEMS[name].advice }));
}

function listAfter(args, flag) {
  const at = args.indexOf(flag);
  if (at === -1) return [];
  const values = (args[at + 1] ?? "").split(",").map((value) => value.trim()).filter(Boolean);
  args.splice(at, 2);
  return values;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const extra = listAfter(args, "--require");
  const skip = new Set(listAfter(args, "--skip"));
  const unknown = [...extra, ...skip].filter((name) => ITEMS[name] === undefined);
  if (unknown.length > 0) {
    console.error(`Unknown name: ${unknown.join(", ")}. Known: ${Object.keys(ITEMS).join(", ")}`);
    process.exit(2);
  }
  const required = [...new Set([...DEFAULT_REQUIRED, ...extra])].filter((name) => !skip.has(name));
  let failed = false;
  for (const root of args.length > 0 ? args : ["."]) {
    for (const folder of appFolders(root)) {
      for (const violation of violations(folder, required)) {
        console.log(`${violation.file}:${violation.line}: [${violation.code}] ${violation.message}`);
        failed = true;
      }
    }
  }
  process.exit(failed ? 1 : 0);
}
