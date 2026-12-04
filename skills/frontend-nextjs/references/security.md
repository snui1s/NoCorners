# Security in the browser

## Secrets

- Only variables named `NEXT_PUBLIC_*` reach the browser, and they are inlined into the bundle at build time. Never put a secret, key or internal URL behind that prefix. `check-public-env.mjs` from setup-guardrails fails on names that end in a secret word; it cannot judge an internal URL, so that one is on you.
- Code that uses secrets stays on the server. Mark such modules with `import "server-only"` so importing them from a client component fails the build.

## Rendering untrusted content

- No `dangerouslySetInnerHTML` (Oxlint `react/no-danger` reports it). If HTML from outside must be shown, sanitise it with a maintained sanitiser on the server and keep the exception in one component.
- Never build a URL for `href` or `src` from user input without checking the scheme; `javascript:` URLs run code.
- Validate redirect targets (`?next=`) against a list of internal paths to avoid open redirects.

## Authentication

- Protect pages on the server: check the session in a layout, a server component or `proxy.ts` before rendering. (Next.js 16 renamed `middleware.ts` to `proxy.ts`; the old name is deprecated.) Hiding a button is not access control; the backend decides every request.
- Session cookies are set by the backend with `HttpOnly`, `Secure` and `SameSite`. Do not copy tokens into `localStorage`.
- State-changing requests send the CSRF token through the API client; components never handle it.
- On a 401 from the API, the client clears the session state in one place and sends the user to sign in.

## Calling services

- The browser calls only your own API (see the main rules). Oxlint `no-restricted-globals` makes `fetch` an error outside the API client folder.

Machine-enforced: `react/no-danger`, `fetch` outside the API client. Judgement: secrets, redirects, route protection.
