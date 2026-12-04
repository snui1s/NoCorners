# App Router features

## Route files

- `loading.tsx`: a skeleton shaped like the page, shown while server components load.
- `error.tsx`: a client component that shows a message and a retry; keep the error details out of the UI and in the logs.
- `not-found.tsx`: for missing resources; call `notFound()` from the server component instead of rendering an empty page.
- Set titles and descriptions with the `metadata` export or `generateMetadata`, not by editing `<head>` by hand.

## Caching

- Caching defaults have changed between Next.js versions (15 stopped caching `fetch` by default; 16 adds the `"use cache"` directive). Read the project's Next.js version and its docs before relying on any default.
- Be explicit instead: data that is per-user or changes often is not cached; data that is shared and slow to compute is cached with a stated lifetime or tag, and revalidated when it changes.
- Never cache a response that depends on the user's cookies under a shared key.

## Assets and size

- Images through `next/image` with width and height (or `fill` inside a sized box), so the page does not jump.
- Fonts through `next/font`, which self-hosts them; no runtime request to a font CDN.
- Heavy client-only libraries (PDF viewers, editors, charts) load with a dynamic `import()` inside the component that needs them, so other pages do not pay for them.
- Keep `"use client"` at the leaves (see [structure.md](structure.md)); every client component adds to the bundle.
