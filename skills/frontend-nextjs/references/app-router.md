# App Router features

## Route files

- `loading.tsx`: a skeleton shaped like the page, shown while server components load.
- `error.tsx`: a client component that shows a message and a retry; keep the error details out of the UI and in the logs.
- `not-found.tsx`: for missing resources; call `notFound()` from the server component instead of rendering an empty page.
- Set titles and descriptions with the `metadata` export or `generateMetadata`, not by editing `<head>` by hand.

## Caching

The defaults changed across versions, so read the project's Next.js version first. Checked against nextjs.org on 2026-12-04:

- **Next.js 15+:** `fetch` requests, `GET` route handlers and client navigations are not cached by default (14 cached them).
- **Next.js 16 with Cache Components:** `"use cache"` is stable and turned on with `cacheComponents: true` in `next.config.ts`. Set a lifetime with `cacheLife` and a tag with `cacheTag`, both imported from `next/cache`. For most cases `"use cache"` replaces `unstable_cache`.
- **Invalidation in 16:** `revalidateTag(tag, profile)` takes a cache-life profile as a required second argument; the one-argument form is deprecated. `updateTag(tag)` is the Server Actions-only call for read-your-writes after a mutation.

Rules whatever the version:

- Data that is per-user or changes often is not cached. Data that is shared and slow to compute is cached with a stated lifetime or tag, and invalidated when it changes.
- Never cache a response that depends on the user's cookies under a shared key.
- Make the choice explicit in code; do not rely on a default the next upgrade may change.

## Assets and size

- Images through `next/image` with width and height (or `fill` inside a sized box), so the page does not jump.
- Fonts through `next/font`, which self-hosts them; no runtime request to a font CDN.
- Heavy client-only libraries load with a dynamic `import()`, as in [frontend-react components](../../frontend-react/references/components.md).
- Keep `"use client"` at the leaves (see [structure.md](structure.md)); every client component adds to the bundle.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] The project's Next.js version was read before choosing how to cache.
- [ ] Each cached read states a lifetime or a tag, and is invalidated when the data changes.
- [ ] Nothing that depends on a user's cookies is cached under a shared key.
- [ ] `loading.tsx` has the shape of the page; `notFound()` is used for a missing resource.
- [ ] Title and description come from `metadata` or `generateMetadata`.
- [ ] Images use `next/image` with a size; fonts use `next/font`.
