# Launch checklist for a Next.js site

A page that works is not a site that is finished. Lint, types and tests judge what is there; none of them notices a file that was never written. Before you call a new site or app done, list what a finished one has, check each item exists, and say which are missing. Checking only what you built cannot find what you left out.

## Files in the App Router folder

The first four are checked by `check-route-files.mjs` from [setup-guardrails](../../setup-guardrails/SKILL.md), so a project with the guardrails fails the full check without them.

| File | Why | Notes |
|---|---|---|
| `not-found.tsx` | A wrong address shows the site's own 404, not Next's unstyled default. | Same header and footer, one way home, plain words. A header link such as `#how` points at a section the 404 page does not have, so give those links a `/` prefix there. |
| `error.tsx` | An error in a page shows a message and a retry, not a blank screen. | A client component; keep error details in the logs, not the page. |
| `global-error.tsx` | The root layout itself can fail; this replaces it. | Must render its own `<html>` and `<body>`. |
| `icon.svg` or `icon.png` (or `public/favicon.ico`) | The browser tab shows the site's own icon. | An SVG used as an icon does not load the page's fonts: draw text as paths or embed the font. |

### Starting files

Short versions to adapt: use the project's own layout components and design tokens, and the product's own mark for the icon. They follow Next.js 16.3 and later, where the error files get `retry` (it fetches again; before 16.3 use `reset`, which only re-renders) and `error` is `unknown`: check `error instanceof Error` before reading it.

```tsx
// app/not-found.tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This address does not lead to a page.</p>
      <Link href="/">Go to the home page</Link>
    </main>
  );
}
```

```tsx
// app/error.tsx
"use client";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main>
      <h1>Something went wrong</h1>
      <p>Try again. If it keeps happening, come back later.</p>
      <button type="button" onClick={retry}>Try again</button>
    </main>
  );
}
```

```tsx
// app/global-error.tsx: replaces the root layout, so it brings its own <html> and <body>.
"use client";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <main>
          <h1>Something went wrong</h1>
          <button type="button" onClick={retry}>Try again</button>
        </main>
      </body>
    </html>
  );
}
```

`app/icon.svg`: the product's mark as paths, with no text that depends on a web font. Next adds the `<link rel="icon">` itself.

Opt in with `--require` for a public site: `apple-icon.png` (180x180, the iPhone home-screen icon), `opengraph-image.png` (1200x630, the picture shown when a link is shared), `robots.ts`, `sitemap.ts`, `manifest.ts` (if it can be installed as an app) and `loading.tsx`. A signed-in app needs no sitemap; skip what does not apply, in `guardrails.json`.

## In the pages themselves

- A title and a description on every page, through `metadata` or `generateMetadata`; `metadataBase` once the real domain is known, so share images get absolute URLs.
- `lang` on `<html>`, and a `theme-color` per colour scheme through the `viewport` export.
- A `<main>` landmark, one `<h1>`, heading levels that do not skip, and a skip link.
- The default production build passes (`next build`), not only the dev server.

## Speed

Targets for a good page, from Google's Core Web Vitals, at the 75th percentile of real visits:

- LCP (the largest element is painted): 2.5 seconds or less.
- INP (the page answers an input): 200 ms or less.
- CLS (the layout moves by itself): 0.1 or less.

Measure the production build (`next build`, then `next start` or the deployed page) with Lighthouse's mobile setting, not the dev server. Lighthouse gives LCP and CLS; INP needs real visits, so use its Total Blocking Time as a stand-in and say that INP is not measured.

What usually fixes a slow page:

- The main image above the fold loads first and is never lazy. Read the installed Next version's docs for the `next/image` prop; the name has changed between versions. Images below the fold stay lazy, which is the default.
- `sizes` on every `next/image` that is not full width, so a phone does not download the desktop picture.
- Only the font weights the design uses, through `next/font` (rule 33 of ui-design allows three).
- `"use client"` at the leaves, and a heavy widget (chart, editor, map) loaded with `next/dynamic`.

A starting budget for the first load of a public page on a phone, compressed: about 170 KB of JavaScript, 180 KB for the main image, 100 KB of fonts. It is a rule of thumb, not a standard; the three targets above decide.

## When you report

Name every item above that does not exist and why (not needed, or not done yet). "The site is done" with the list silent is the mistake this checklist exists to catch.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] `not-found`, `error`, `global-error` and an icon exist.
- [ ] A public site has its share image, Apple icon, robots and sitemap, or the reason it does not.
- [ ] Every page has a title and a description.
- [ ] `lang` and `theme-color` are set.
- [ ] One `<main>`, one `<h1>`, no skipped heading level, and a skip link.
- [ ] LCP and CLS were measured on a production build, and INP reported as not measured without real visits.
- [ ] The default `next build` passes.
- [ ] Everything missing is named in the reply.
