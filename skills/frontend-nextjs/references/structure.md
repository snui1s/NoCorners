# Structure (Next.js)

```
src/
  app/                 routes: page.tsx, layout.tsx, not-found.tsx, route groups like (app) and (auth)
  components/<feature>/  UI for a feature, with its tests beside it
  lib/
    api-client/        the one place that calls the backend (+ types.ts)
    auth/              session provider and validation
```

Route groups in parentheses share a layout without changing the URL, for example `(app)` for signed-in screens and `(auth)` for login. Components, props and helpers follow [frontend-react components](../../frontend-react/references/components.md).

## Server and client components

- Default to server components. They send no JavaScript for themselves and can read data directly.
- Add `"use client"` only to a component that uses state, effects, event handlers (`onClick`), or browser APIs (`window`, `localStorage`).
- Push the boundary down: a page stays on the server and renders one small client component for the interactive part.
- Pass serialisable props from server to client. Do not import a server-only module into a client file.
- A client file whose component uses none of the above should not have the directive; the `no-unneeded-use-client` rule reports it.

## Pages

- A page composes components and a loading skeleton in `Suspense`; it holds no business logic.
- Provide `not-found` and error UI for the route.
- Metadata (title, language) is set in the layout; set `lang` correctly.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] Components are server components unless they need state, effects, events or a browser API.
- [ ] `"use client"` is on the smallest component, not on a page or layout.
- [ ] No client file imports a server-only module, and props across the boundary are serialisable.
- [ ] The page composes components and holds no business logic.
- [ ] The route has its loading, not-found and error UI.
