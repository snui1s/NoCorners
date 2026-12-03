# Frontend lint base: anti-slop vs cloudflare/oxlint-config

Compared on 2026-12-03. Cloudflare facts come from its README, `index.js` and `package.json` (v0.2.0, Apache-2.0, 5 commits, last release 2026-11-23). Rules it inherits from `@nkzw/oxlint-config` were not read.

## What each one is

| | anti-slop (vendored in `install-anti-slop`) | `@cloudflare/oxlint-config` |
|---|---|---|
| Kind | Oxlint JS plugin: 19 custom rules (plus the native `oxc/no-accumulating-spread`) | Shareable config preset. Ships no custom rules; turns on built-in Oxlint rules |
| Needs | `@oxlint/plugins` pinned to the Oxlint version | `oxlint`, a type-aware runner (`tsrs`), Node 22.18+ |
| Install | Copied into the repo (the repo owns the rules) | `npm install -D`, then `extends: [cloudflare]` |
| React / Next.js | None | None (README only suggests a `checksVoidReturn` tweak for JSX) |
| Maturity | Upstream is a vendored snapshot | New (two weeks of history), 359 stars |

## Coverage

None of the 18 anti-slop rule names exist in the cloudflare config. They do not overlap; they check different things.

- **Only anti-slop:** safety comment before a type assertion, no chained assertions, no widen-then-assert, no `unknown` parameters or returns, no object parameters, no module mocking, no runtime `typeof`, readable spacing, array and reduce patterns.
- **Only cloudflare (type-aware built-ins):** `no-unsafe-*` (argument, assignment, call, member access, return, type assertion), `no-floating-promises`, `no-misused-promises`, `switch-exhaustiveness-check`, `no-non-null-assertion`, `consistent-type-imports`, ban on `@ts-ignore`, `@ts-expect-error` needing a description.

The nearest relatives are `typescript/no-unsafe-type-assertion` and `require-safety-comment-for-type-assertion`: one forbids unsafe assertions, the other demands the reason when one is unavoidable.

## Recommendation

Use anti-slop as the base, as decided in the design. The premise that cloudflare "adopted most of anti-slop" does not hold for the current release: it ships a different set of rules, and adopting it would drop all of anti-slop's checks.

Add cloudflare's type-aware rules **in addition**, because they close gaps anti-slop does not touch (floating promises, `no-unsafe-*`, `@ts-ignore`). Cost: type-aware linting needs `tsrs` and is slower, and the preset is young (0.2.0). Adopt it behind a flag in `setup-guardrails` and let the project opt in, rather than making it the default.

## Decision

The user chose the optional layer on 2026-12-03: anti-slop is the base, cloudflare's type-aware rules are offered and the project opts in.
