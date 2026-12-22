# Security in the browser

## Secrets

Everything in the browser bundle is public. Each framework inlines variables with its client prefix into the bundle at build time:

| Framework | Prefix sent to the browser |
|---|---|
| Next.js | `NEXT_PUBLIC_` |
| Vite, React Router | `VITE_` (Vite's default `envPrefix`; a project can change it) |
| Create React App | `REACT_APP_` |
| Expo | `EXPO_PUBLIC_` |
| Gatsby | `GATSBY_` |

- Never put a secret, key or internal URL behind the client prefix. `check-public-env.mjs` from setup-guardrails fails on such names that end in a secret word; pass a custom Vite `envPrefix` with `--prefix`. It cannot judge an internal URL, so that one is on you.
- A single-page app has no server of its own: anything it needs a secret for goes through your backend.

## Rendering untrusted content

- No `dangerouslySetInnerHTML` (Oxlint `react/no-danger` reports it). If HTML from outside must be shown, sanitise it with a maintained sanitiser on the server and keep the exception in one component.
- Never build a URL for `href` or `src` from user input without checking the scheme; `javascript:` URLs run code.
- Validate redirect targets (`?next=`) against a list of internal paths to avoid open redirects.

## Authentication

- Hiding a button or a route is not access control; the backend decides every request.
- Session cookies are set by the backend with `HttpOnly`, `Secure` and `SameSite`. Do not copy tokens into `localStorage`.
- State-changing requests send the CSRF token through the API client; components never handle it.
- On a 401 from the API, the client clears the session state in one place and sends the user to sign in.

## Calling services

- The browser calls only your own API (see the main rules). Oxlint `no-restricted-globals` makes `fetch` an error outside the API client folder.

Machine-enforced: `react/no-danger`, `fetch` outside the API client, secret names behind a client prefix. Judgement: internal URLs, redirects, route protection.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] No secret, key or internal URL behind a client prefix.
- [ ] No `dangerouslySetInnerHTML` without a sanitiser on the server.
- [ ] A URL from user input has its scheme checked before `href` or `src`.
- [ ] Redirect targets are checked against internal paths.
- [ ] No token in `localStorage`.
- [ ] A hidden button is not the only protection; the backend decides.
- [ ] A 401 clears the session in one place and leads to sign-in.
- [ ] The browser calls only your own API.
