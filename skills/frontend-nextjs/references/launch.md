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
- A `<main>` landmark, one `<h1>`, and a skip link.
- The default production build passes (`next build`), not only the dev server.

## When you report

Name every item above that does not exist and why (not needed, or not done yet). "The site is done" with the list silent is the mistake this checklist exists to catch.
