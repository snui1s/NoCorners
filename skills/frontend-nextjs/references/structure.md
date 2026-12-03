# Structure

```
src/
  app/                 routes: page.tsx, layout.tsx, not-found.tsx, route groups like (app) and (auth)
  components/<feature>/  UI for a feature, with its tests beside it
  lib/
    api-client/        the one place that calls the backend (+ types.ts)
    auth/              session provider and validation
```

Route groups in parentheses share a layout without changing the URL, for example `(app)` for signed-in screens and `(auth)` for login.

## Server and client components

- Default to server components. They send no JavaScript for themselves and can read data directly.
- Add `"use client"` only to a component that uses state, effects, event handlers (`onClick`), or browser APIs (`window`, `localStorage`).
- Push the boundary down: a page stays on the server and renders one small client component for the interactive part.
- Pass serialisable props from server to client. Do not import a server-only module into a client file.
- A client file whose component uses none of the above should not have the directive; the `no-unneeded-use-client` rule reports it.

## Components

- One component per file; the file, the component and its test share the name.
- Props are a named type, not an inline object type repeated in several places.
- Prefer composition over a prop that switches many behaviours. A component with a long list of boolean props wants splitting.
- Pure helpers (formatting, validation) live beside the component or in `lib/`, with their own tests.
- Keep a file readable in one screen of thought; split before it grows past what a reviewer can hold in mind.

## Pages

- A page composes components and a loading skeleton in `Suspense`; it holds no business logic.
- Provide `not-found` and error UI for the route.
- Metadata (title, language) is set in the layout; set `lang` correctly.
