---
name: frontend-nextjs
description: Structure and conventions for Next.js App Router frontends in TypeScript. Use when adding or changing a page, layout, component, hook, form, API call, auth or session handling, client state, or frontend tests. Covers folder layout, server vs client components, a single API client layer, data loading, state, secrets and NEXT_PUBLIC variables, dangerouslySetInnerHTML, route protection, caching, loading and error pages, and tests that query by role and label.
---

# Frontend (Next.js)

Keep the browser code boring and predictable. Follow [no-shortcuts](../no-shortcuts/SKILL.md) for comments and suppressions, and [ui-design](../ui-design/SKILL.md) for anything visual. The `anti-slop` and `anti-slop-react` lint plugins from [setup-guardrails](../setup-guardrails/SKILL.md) enforce part of this.

## The five rules

1. **One API client.** All calls to the backend live in one module that owns the base URL, auth cookies, CSRF, error mapping and types. Components never call `fetch` directly. Details: [data-and-state](references/data-and-state.md).
2. **Server first.** A component is a server component until it needs state, effects, event handlers or a browser API. Add `"use client"` to the smallest component that needs it, not to the page. Details: [structure](references/structure.md).
3. **The browser talks only to your own API.** Never call a third-party or internal service from the browser; route it through the backend.
4. **Types come from one place.** API response and request types are defined once next to the client and reused. Parse unknown input at the boundary, then branch on the typed value; do not scatter `typeof` checks or casts.
5. **Test behaviour through roles and labels.** Details: [testing](references/testing.md).

## Adding a screen: checklist

1. Route in `app/` (a `page.tsx`, with a `layout.tsx` only if it shares chrome). Keep the page a server component that composes components.
2. Feature components under `components/<feature>/`. One component per file, named like the file.
3. Data through the API client; add a typed function there if none fits.
4. Loading and error states: a skeleton shaped like the content (so layout does not jump) and an error message with `role="alert"`.
5. Styling from tokens ([ui-design](../ui-design/SKILL.md)); the shared button styles; no new CSS files.
6. A test next to the component. Run the project check (format, types, lint, tests) before calling it done.

## Security and App Router

- Never put a secret behind `NEXT_PUBLIC_`; no `dangerouslySetInnerHTML`; protect pages on the server, not by hiding UI. Details: [security](references/security.md).
- Use `loading.tsx`, `error.tsx`, `not-found.tsx`, `next/image`, `next/font`; make caching explicit because the defaults differ between Next.js versions (15 stopped caching `fetch`; 16 adds `"use cache"` and `proxy.ts`). Details: [app-router](references/app-router.md).

## Copying existing code

Before copying a pattern from existing code, check that the file is not listed in `.claude/known-debt.md`. Files in it still break the project's own rules; copy from a file that is not, or from the project's chosen example files (the `examples` list in `.claude/guardrails.json`, when set).

## Never

- `fetch` inside `useEffect` for data; use a server component or the API client from an event or a data hook.
- `any`, `as unknown as T`, `@ts-ignore`, or a silenced lint rule to make types pass.
- State copied from props into `useState` and kept in sync by an effect; derive it instead.
- Business rules duplicated from the backend. The UI may hide an action, but the backend is the authority.
