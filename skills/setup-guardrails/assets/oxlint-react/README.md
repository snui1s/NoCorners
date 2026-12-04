# anti-slop-react

An additive Oxlint JS plugin for React and Next.js. It sits beside `anti-slop` and never edits its rules.

| Rule | Flags | Why |
|---|---|---|
| `no-hardcoded-colour-in-classname` | Arbitrary colours (`bg-[#fff]`, `text-[rgb(...)]`, `bg-[color:#fff]`, `[background-color:#fff]`; with `{ "forbidPalette": true }` also palette classes such as `bg-red-500`) and px/rem radii (`rounded-[4px]`) in `className`, `cn`, `clsx`, `cva`, `twMerge`; and a literal colour as a value in the `style` prop (`style={{ color: "#fff" }}`) | Enforces the `ui-design` token rule. Values that read a CSS variable (`color-mix(... var(--x) ...)`), `rounded-[50%]` and `rounded-[999px]` are allowed |
| `no-fetch-in-effect` | A direct `fetch(...)` in the callback of `useEffect` or `useLayoutEffect` | Data goes through a server component or the API client layer. A `fetch` in an event handler is fine |
| `no-unneeded-use-client` | `"use client"` in a file with no hook, `on*` handler or browser global | Keeps components on the server |

## Candidates checked and kept or dropped

Run against `smart_inbox/apps/web/src` (81 files, read-only copy):

- `no-hardcoded-colour-in-classname`: 36 findings at first. 16 were false positives (`color-mix` built from variables, circle and pill radii), fixed in the rule. 20 remain and are real: hex colours in the scan dialog and PDF page, a `rgb(0_0_0/0.55)` scrim.
- `no-fetch-in-effect`: 0 findings.
- `no-unneeded-use-client`: 0 findings across 34 files with the directive.

## Enable

Register next to anti-slop in the Oxlint config (and add `tools/oxlint/anti-slop-react/**` to `ignorePatterns`):

```json
{
  "jsPlugins": [{ "name": "anti-slop-react", "specifier": "./tools/oxlint/anti-slop-react/index.ts" }],
  "rules": {
    "anti-slop-react/no-hardcoded-colour-in-classname": "error",
    "anti-slop-react/no-fetch-in-effect": "error",
    "anti-slop-react/no-unneeded-use-client": "warn"
  }
}
```

`no-unneeded-use-client` is a heuristic and starts at `warn`: it counts hooks, `on*` handlers, browser globals, `createContext` and member components such as `<motion.div>`, but it cannot see that a file is a deliberate client boundary for a library. Check a warning before removing the directive. The colour rule covers `className`, `cn`, `clsx`, `cva`, `twMerge` and arbitrary values only; it does not see a class string kept in a constant, inline `style` colours or palette classes.

The plugin imports `@oxlint/plugins`; pin it to the same version as `oxlint`, and the nearest `package.json` must have `"type": "module"`.

## Tests

`scripts/oxlint-react.test.mjs` runs the real `oxlint` over fixtures. Set `OXLINT_DIR` to a folder whose `node_modules` has `oxlint` and `@oxlint/plugins` at one version, then `node --test scripts/oxlint-react.test.mjs`.
