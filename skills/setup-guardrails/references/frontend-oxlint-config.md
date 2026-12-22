# Oxlint configuration for the frontend

`install.mjs` copies the plugins into `tools/oxlint/`. This file is what to merge into the project's Oxlint config (`oxlint.config.ts`, `.oxlintrc.json`, or `lint` in a Vite+ config). Keep every existing entry.

## Dependencies

Pin `@oxlint/plugins` to exactly the same version as `oxlint` so a future upgrade moves both. Read the installed `oxlint` version from the lockfile and install `@oxlint/plugins` at that version as a dev dependency. Only when the repository has no `oxlint` query `npm view oxlint version` and install both at it. The nearest `package.json` of the plugin files must have `"type": "module"`. Do not replace the package manager or rewrite unrelated ranges.

## Config

```json
{
  "ignorePatterns": [
    ".agents/**", ".claude/**", ".codex/**", ".cursor/**", ".gemini/**", ".opencode/**", ".windsurf/**",
    "tools/oxlint/**", "tools/guardrails/**"
  ],
  "plugins": ["typescript", "unicorn", "oxc", "react", "jsx-a11y"],
  "jsPlugins": [
    { "name": "anti-slop", "specifier": "./tools/oxlint/anti-slop/index.ts" },
    { "name": "anti-slop-react", "specifier": "./tools/oxlint/anti-slop-react/index.ts" }
  ],
  "rules": {
    "oxc/no-accumulating-spread": "error",
    "anti-slop/no-array-filter-map": "error",
    "anti-slop/no-reduce-accumulator-copy": "error",
    "anti-slop/no-chained-type-assertions": "error",
    "anti-slop/no-conditional-empty-object-spread": "error",
    "anti-slop/no-known-value-widening": "error",
    "anti-slop/no-module-mocking": "error",
    "anti-slop/no-object-parameters": "error",
    "anti-slop/no-reflect-apply": "error",
    "anti-slop/no-reflect-get": "error",
    "anti-slop/no-runtime-typeof": "error",
    "anti-slop/no-shape-in-symbol-names": "error",
    "anti-slop/no-unknown-parameters": "error",
    "anti-slop/no-unknown-returns": "error",
    "anti-slop/no-unknown-type-aliases": "error",
    "anti-slop/no-unsafe-dictionary-type": "error",
    "anti-slop/no-widen-then-assert": "error",
    "anti-slop/require-readable-spacing": "error",
    "anti-slop/require-safety-comment-for-type-assertion": "error",
    "anti-slop-react/no-hardcoded-colour-in-classname": "error",
    "anti-slop-react/no-fetch-in-effect": "error",
    "anti-slop-react/no-unneeded-use-client": "warn",
    "typescript/no-non-null-assertion": "error",
    "react/no-danger": "error",
    "jsx-a11y/alt-text": ["error", { "img": ["Image"] }],
    "no-restricted-globals": ["error", { "name": "fetch", "message": "Call the backend through the API client module, not fetch." }],
    "no-restricted-properties": [
      "error",
      { "object": "window", "property": "fetch", "message": "Call the backend through the API client module, not fetch." },
      { "object": "globalThis", "property": "fetch", "message": "Call the backend through the API client module, not fetch." },
      { "object": "self", "property": "fetch", "message": "Call the backend through the API client module, not fetch." }
    ]
  },
  "overrides": [
    { "files": ["**/*.test.ts", "**/*.test.tsx"], "rules": { "anti-slop/no-module-mocking": "off", "typescript/no-non-null-assertion": "off", "no-restricted-globals": "off", "no-restricted-properties": "off" } },
    { "files": ["src/lib/api-client/**"], "rules": { "no-restricted-globals": "off", "no-restricted-properties": "off" } }
  ]
}
```

`plugins` lists Oxlint's built-in plugins to turn on; it replaces the default set, so keep `typescript`, `unicorn` and `oxc` next to `react` (without `react`, `react/no-danger` does nothing; checked on Oxlint 1.95). `react/no-danger` bans `dangerouslySetInnerHTML`. `jsx-a11y/alt-text` reports an image with no `alt`; the `img` option adds `next/image`'s `Image`, which the rule does not see by itself. A decorative image passes with `alt=""`. Turning on the `jsx-a11y` plugin also turns on its other correctness rules as warnings (for example a heading with no content), so record or update the baseline in an existing project (both checked on Oxlint 1.95). `no-restricted-globals` makes `fetch` an error everywhere except the API client folder (change `src/lib/api-client/**` to the project's client path) and tests. `no-restricted-properties` closes the same rule for `window.fetch`, `globalThis.fetch` and `self.fetch`, which `no-restricted-globals` does not see (checked on Oxlint 1.95). If the project has more than one config file, change the client path in both overrides. On the Next.js sample it found one `fetch` outside the client (a PDF download) and no `dangerouslySetInnerHTML`.

`typescript/no-non-null-assertion` flags `value!`. On the Next.js sample it found 18 uses (6 outside tests), so adopt it with a baseline in an existing project.

The copied plugins and checkers are not the project's code and are not written for its compiler settings. When the frontend's `tsconfig.json` includes every folder (`**/*.ts`, the Next.js default), add `"tools/oxlint"` and `"tools/guardrails"` to its `exclude`, keeping `"node_modules"`; otherwise `tsc` and `next build` fail on them. `install.mjs` prints a warning when this is needed.

Do not broadly ignore all dot-directories; some repositories keep owned source there. For Vite+, put these under `lint.ignorePatterns`, `lint.jsPlugins`, `lint.rules` and add the same ignore patterns to `fmt.ignorePatterns` so `vp check` does not reformat the plugins.

## Monorepos

`install.mjs` puts the frontend tools next to the package that has the `package.json` (for example `apps/web/tools/oxlint/`), because two things were tested to fail otherwise:

- A `jsPlugins` specifier is relative to the **config file**, so the plugins must sit where `./tools/oxlint/...` points from the Oxlint config.
- Node resolves `@oxlint/plugins` from the **plugin file's location**, so a plugin at the repository root cannot see `apps/web/node_modules`.

With a `package.json` at the root, everything goes to the root. With several nested packages and none at the root it installs at the root and tells you to pass `--web <folder>`.

In `guardrails.json`, run the frontend commands inside that package with `baseline.mjs --cwd apps/web` (for example `node .claude/hooks/guardrails/baseline.mjs check --cwd apps/web --paths {files} -- npx oxlint --format unix {files}`); paths are still recorded from the repository root, so `--paths` and the baseline agree. ruff and Oxlint 1.95 find their own config from a file path, so running them on absolute paths works too. Two frontend packages cannot share one Oxlint run, because both configs load plugins named `anti-slop` from different copies; in `fast`, give the extension a map from folder to command, and `run-checks.mjs` sends each command only its folder's files:

```json
"tsx": {
  "web": "node .claude/hooks/guardrails/baseline.mjs check --tool oxlint-web --cwd web --paths {files} -- npx oxlint --format unix {files}",
  "admin": "node .claude/hooks/guardrails/baseline.mjs check --tool oxlint-admin --cwd admin --paths {files} -- npx oxlint --format unix {files}"
}
```

## Effect rules (opt-in)

Register only when the repository declares `effect` in a package manifest, or the user asks. Do not enable them because Effect appears in a lockfile.

```json
{
  "jsPlugins": [{ "name": "anti-slop-effect", "specifier": "./tools/oxlint/anti-slop/effect/index.ts" }],
  "rules": {
    "anti-slop-effect/no-manual-effect-error-tag": "error",
    "anti-slop-effect/no-manual-tag-comparison": "error",
    "anti-slop-effect/no-manual-tagged-construction": "error",
    "anti-slop-effect/no-service-constructor-imports": "error",
    "anti-slop-effect/prefer-effect-match": "error"
  }
}
```

It checks relative project imports; package-alias imports are not covered.

## Notes on specific rules

- `no-array-filter-map`: prefer a lazy `.values().filter(...).map(...).toArray()` pipeline only when the runtime has iterator helpers; otherwise a single `flatMap` or a locally mutating reducer. Review callback order, indexes, sparse arrays and `thisArg` before rewriting. Receiver types are not inferred.
- `no-reduce-accumulator-copy` pairs with native `oxc/no-accumulating-spread`. Mutating a fresh local accumulator is allowed; named callbacks and nested accumulator properties are not fully analysed, so do not claim every quadratic reducer is ruled out.
- `require-readable-spacing`: apply with lint autofix, run the formatter, then lint again; a second fix/format pass must change nothing. Keep whitespace fixes in a separate commit from semantic edits. Do not enable a whole competing formatting preset.
- Do not suppress a rule, lower a severity, add an unsafe cast or launder a type to make lint pass; see [no-shortcuts](../../no-shortcuts/SKILL.md).
