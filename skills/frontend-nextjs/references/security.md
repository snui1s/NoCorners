# Security in Next.js

The rules for every React app are in [frontend-react security](../../frontend-react/references/security.md): secrets and client prefixes, untrusted HTML, URLs and redirects, cookies, CSRF and 401 handling. This page adds what Next.js changes.

## Secrets

- Only variables named `NEXT_PUBLIC_*` reach the browser, and they are inlined into the bundle at build time. Never put a secret, key or internal URL behind that prefix.
- Code that uses secrets stays on the server. Mark such modules with `import "server-only"` so importing them from a client component fails the build.

## Route protection

- Protect pages on the server: check the session in a layout, a server component or `proxy.ts` before rendering. (Next.js 16 renamed `middleware.ts` to `proxy.ts`; the old name is deprecated.) Hiding a button is not access control; the backend decides every request.

Machine-enforced: `check-public-env.mjs` for `NEXT_PUBLIC_` names, the `server-only` import at build time. Judgement: route protection.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] No secret, key or internal URL in a `NEXT_PUBLIC_` name.
- [ ] Modules that use a secret start with `import "server-only"`.
- [ ] Protected pages check the session on the server before they render.
- [ ] The [frontend-react security list](../../frontend-react/references/security.md#checklist) was checked too.
