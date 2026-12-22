# Data and state

## The API client

One module (for example `lib/api-client/index.ts`) wraps every backend call.

```ts
export class ApiError extends Error {
  constructor(public status: number, public code: ErrorCode, public retryAfter?: number) { super(code); }
}
```

It owns: the base path, `credentials: "same-origin"`, the CSRF token for state-changing methods, JSON encoding, mapping failures to one `ApiError` with a stable `code`, and emitting a single event when the session expires. Each backend operation is a typed function (`listDocuments`, `renameFolder`) that components import.

- Components never build URLs or call `fetch`.
- The response is parsed and typed at this boundary. Where a value arrives untyped (a raw JSON body), decode it here, once. If a lint rule needs a disable at this boundary, it carries the rule and a reason, and only here.
- Errors are `ApiError` with a `code`; the UI maps the code to a message in the user's language. Never show raw server text.
- Add a test per client function for the success path, an error code, and the CSRF retry.

## Loading data

- Load initial data where the framework gives you a place for it: a server component in Next.js (see frontend-nextjs), a route `loader` in React Router, otherwise a data hook built on the API client.
- On the client, load through the API client from an event or a small data hook with clear loading, error and empty states. Do not fetch in `useEffect` directly.
- Show a skeleton that matches the final layout. Update optimistically for cheap reversible actions and roll back on error (craft rule 29).

## State

- Keep state as local as possible. Lift it only to the nearest common parent.
- Derive values from props and state during render; do not mirror them into more state with an effect.
- The URL is state for anything shareable (filters, panel open, selected folder): use search params, so back/forward and links work.
- One session provider holds the signed-in user; do not re-fetch it in each component.
- A global store is a last resort and needs a reason in the PR, not a comment in code.

## Forms

- Validate on the client for speed with the same rules as the backend (shared validation functions with tests); the backend still decides.
- Disable the submit button while pending; show field errors next to the field with `role="alert"`; keep the user's input after an error.
- Never trust the client for security (see the backend skill's access rules).

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] No component calls `fetch` or builds a URL; the API client does.
- [ ] Responses are parsed and typed once, in the client.
- [ ] Errors show a message in the user's language, never raw server text.
- [ ] A new client function has tests for success, an error code and the CSRF retry.
- [ ] No data `fetch` in `useEffect`.
- [ ] No state mirrors props or other state.
- [ ] What can be shared as a link is in the URL.
- [ ] No new global store without a reason.
- [ ] Forms keep the input after an error, show errors beside the field and block a double submit.
