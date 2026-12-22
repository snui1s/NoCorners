---
name: frontend-nextjs
description: Next.js App Router specifics for TypeScript frontends, on top of frontend-react. Use when adding or changing a Next.js page, layout, route file, server or client component, server-only module, route protection with proxy.ts, NEXT_PUBLIC variables, caching (fetch, "use cache", revalidateTag), next/image or next/font, or creating the app folder and root layout of a new site. Covers server components first, the "use client" boundary, the app/ folder and route groups, the files a new app needs before it goes live (not-found, error, global-error, icon), metadata, and caching that changed between Next.js 14, 15 and 16.
---

# Frontend (Next.js)

Everything in [frontend-react](../frontend-react/SKILL.md) applies: one API client, no `fetch` in `useEffect`, types from one place, nothing secret in the bundle, tests by role and label. Read it first. This skill adds what is specific to the Next.js App Router.

## The rules

1. **Server first.** A component is a server component until it needs state, effects, event handlers or a browser API. Add `"use client"` to the smallest component that needs it, not to the page. Details: [structure](references/structure.md).
2. **Initial data loads in a server component**, through the API client or a server-only module; client components load more from an event or a data hook.
3. **Secrets stay on the server.** `NEXT_PUBLIC_*` is public; modules that use secrets start with `import "server-only"`. Details: [security](references/security.md).
4. **Protect pages on the server**, in a layout, a server component or `proxy.ts`, not by hiding UI.
5. **Make caching explicit.** The defaults differ between Next.js versions (15 stopped caching `fetch`; 16 adds `"use cache"` and `proxy.ts`). Details: [app-router](references/app-router.md).
6. **The root layout comes with its route files.** In the change that creates `app/layout.tsx`, also create `not-found.tsx`, `error.tsx`, `global-error.tsx` and an icon, even when the request names only a layout and a page. No page imports them, so nothing later reminds anyone, and without them a live site shows Next's unstyled 404, a blank screen on an error and no tab icon. Say in your reply that you added them and why. Starting code: [launch](references/launch.md#starting-files).

## Adding a page: checklist

1. Route in `app/` (a `page.tsx`, with a `layout.tsx` only if it shares chrome). Keep the page a server component that composes components.
2. `loading.tsx` with a skeleton shaped like the page, `error.tsx`, and `notFound()` for a missing resource. A new app also needs the files no page imports: `not-found.tsx`, `global-error.tsx` and an icon (see below).
3. Title and description through `metadata` or `generateMetadata`.
4. The rest of the [frontend-react checklist](../frontend-react/SKILL.md#adding-a-screen-checklist): feature components, the API client, tokens, a test, the project check.

## Finishing a new site or app

Before you say it is done, run the [launch checklist](references/launch.md): the 404, error and icon files, a share image, titles and descriptions, and a default `next build`. List each item that does not exist and why. A tool checks the first four (`check-route-files.mjs` in setup-guardrails), but it cannot check the rest, and it cannot check what you did not think to ask.

## Never

- `"use client"` on a page or layout to make one child interactive; move the boundary down.
- A server-only module imported into a client file.
- A secret behind `NEXT_PUBLIC_`.
- A response that depends on the user's cookies cached under a shared key.
- Images without `next/image` sizes, or fonts from a runtime font CDN instead of `next/font`.

## Before you finish

Go through the checklist above when it applies, then the `## Checklist` at the end of each reference file that matches the change (a new page: structure, app-router; a protected page or a secret: security). Fix what fails, and report it in one line as [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists) says.
