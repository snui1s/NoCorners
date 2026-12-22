---
name: frontend-react
description: Structure and conventions for React + TypeScript web frontends on any framework (Vite, React Router, Create React App, Gatsby, Next.js). Use when adding or changing a screen, component, hook, form, API call, auth or session handling, client state, environment variables, or frontend tests. Covers a single API client layer, data loading without fetch in useEffect, derived state, types defined once, client-side env prefixes (NEXT_PUBLIC_, VITE_, REACT_APP_, EXPO_PUBLIC_, GATSBY_) and secrets, dangerouslySetInnerHTML, components and folders, and tests that query by role and label. For Next.js, also use frontend-nextjs.
---

# Frontend (React)

Keep the browser code boring and predictable. Follow [no-shortcuts](../no-shortcuts/SKILL.md) for comments and suppressions, and [ui-design](../ui-design/SKILL.md) for anything visual. The `anti-slop` and `anti-slop-react` lint plugins from [setup-guardrails](../setup-guardrails/SKILL.md) enforce part of this. In a Next.js project, [frontend-nextjs](../frontend-nextjs/SKILL.md) adds server components, the App Router and caching on top of these rules.

## The rules

1. **One API client.** All calls to the backend live in one module that owns the base URL, auth cookies, CSRF, error mapping and types. Components never call `fetch` directly. Details: [data-and-state](references/data-and-state.md).
2. **The browser talks only to your own API.** Never call a third-party or internal service from the browser; route it through the backend.
3. **Types come from one place.** API response and request types are defined once next to the client and reused. Parse unknown input at the boundary, then branch on the typed value; do not scatter `typeof` checks or casts.
4. **Nothing secret in the bundle.** A variable with the framework's client prefix is public. Details: [security](references/security.md).
5. **Test behaviour through roles and labels.** Details: [testing](references/testing.md).

## Adding a screen: checklist

1. The screen goes where the framework puts routes. It composes components and holds no business logic. Details: [components](references/components.md).
2. Feature components under `components/<feature>/`. One component per file, named like the file.
3. Data through the API client; add a typed function there if none fits.
4. Loading and error states: a skeleton shaped like the content (so layout does not jump) and an error message with `role="alert"`.
5. Styling from tokens ([ui-design](../ui-design/SKILL.md)); the shared button styles; no new CSS files.
6. A test next to the component. Run the project check (format, types, lint, tests) before calling it done.

## Copying existing code

Before copying a pattern from existing code, check that the file is not listed in `.claude/known-debt.md`. Files in it still break the project's own rules; copy from a file that is not, or from the project's chosen example files (the `examples` list in `.claude/guardrails.json`, when set).

## Never

- `fetch` inside `useEffect` for data; load through the framework's data entry point, or the API client from an event or a data hook.
- `any`, `as unknown as T`, `@ts-ignore`, or a silenced lint rule to make types pass.
- State copied from props into `useState` and kept in sync by an effect; derive it instead.
- A secret, key or internal URL behind a client prefix such as `VITE_` or `NEXT_PUBLIC_`.
- Business rules duplicated from the backend. The UI may hide an action, but the backend is the authority.

## Before you finish

Go through the checklist above when it applies, then the `## Checklist` at the end of each reference file that matches the change (a new screen: components, data-and-state, testing; anything with input, auth or a URL: security). Fix what fails, and report it in one line as [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists) says.
