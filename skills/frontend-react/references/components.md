# Components and folders

```
src/
  routes/ or pages/      one file per screen; the framework decides the folder (Next.js: app/, see frontend-nextjs)
  components/<feature>/  UI for a feature, with its tests beside it
  lib/
    api-client/          the one place that calls the backend (+ types.ts)
    auth/                session provider and validation
```

## Components

- One component per file; the file, the component and its test share the name.
- Props are a named type, not an inline object type repeated in several places.
- Prefer composition over a prop that switches many behaviours. A component with a long list of boolean props wants splitting.
- Pure helpers (formatting, validation) live beside the component or in `lib/`, with their own tests.
- Keep a file readable in one screen of thought; split before it grows past what a reviewer can hold in mind.

## Screens

- A screen composes components and a loading skeleton; it holds no business logic.
- Every screen that loads data has loading, empty and error states, and a not-found state for a missing resource.
- Set the document title and `lang` in one place (the root layout or the HTML template), not per component.
- Heavy client-only libraries (PDF viewers, editors, charts) load with a dynamic `import()` inside the component that needs them, so other screens do not pay for them.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] One component per file; file, component and test share the name.
- [ ] Props are a named type; no long list of boolean props.
- [ ] The screen composes components and holds no business logic.
- [ ] Loading, empty, error and not-found states exist.
- [ ] Helpers sit beside the component or in `lib/`, with tests.
- [ ] The document title and `lang` are set in one place.
- [ ] Heavy client-only libraries load with a dynamic `import()`.
