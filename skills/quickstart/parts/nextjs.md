# Part: nextjs

A Next.js App Router frontend in TypeScript with Tailwind. Rules: [frontend-nextjs](../../frontend-nextjs/SKILL.md) on top of [frontend-react](../../frontend-react/SKILL.md), and [ui-design](../../ui-design/SKILL.md).

## Kind

frontend

## Folder

`web/` (or `admin/` when it is the second frontend).

## Generate

1. Needs `node` and `npx`. The skill checks them before any part is generated; Node.js installs from https://nodejs.org.
2. Check the flags with `npx create-next-app@latest --help`, then from the project root run it with every answer given, so it never prompts: `CI=1 npx --yes create-next-app@latest <folder> --ts --tailwind --app --src-dir --empty --use-npm --no-eslint --import-alias "@/*" --disable-git --no-agent-feedback --yes`. `--empty` leaves no demo page; `--no-eslint` because the guardrails lint with Oxlint; `--disable-git` because the repository is at the project root. Keep the `AGENTS.md` it writes: it tells agents to read the Next.js docs shipped in `node_modules`.
3. In the folder: add `"type": "module"` to `package.json` (the Oxlint plugins need it), set `@types/node` to the major version of the Node.js that runs it (`npm i -D "@types/node@$(node -p 'process.versions.node.split(".")[0]')"`; the generated range can be too old for the test packages), and add the test packages: `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom`. Add the scripts `"test": "vitest run"` and `"typecheck": "tsc --noEmit"`.

## Shape it

Read frontend-nextjs rules 1, 2, 5 and 6, frontend-react [data-and-state](../../frontend-react/references/data-and-state.md) and [testing](../../frontend-react/references/testing.md) first.

- Replace every generated placeholder: the page's "Hello world", the layout's "Create Next App" metadata (use a title template such as `{ default: "<name>", template: "%s · <name>" }` and a real description), the comment in `next.config.ts`, and the generated `README.md` (one paragraph: what the folder is, how to run it, the env variable).
- Folders follow [frontend-react components](../../frontend-react/references/components.md): UI by feature in `src/components/<feature>/`, each component in its own file with its test beside it, and the API client in `src/lib/api-client/`. The skeleton's one feature is `health`, so its UI goes in `src/components/health/`; every later feature copies that shape. No `hooks/` or `utils/` grab-bag folders: a hook or helper that belongs to one feature lives in that feature's folder.
- API client, the only module that calls the backend: `src/lib/api-client/types.ts` with the response types (`Health`, and `ErrorBody` for `{"error": {"code": string}}`) mirroring the API's schemas, and `src/lib/api-client/index.ts` with the base URL, an `ApiError(status, code)` that carries the API's error code (`unreachable` when no answer came back), a private `get<T>(path)`, and `getHealth()`.
- Home page (`src/app/page.tsx`): a server component with its `metadata`, one `<h1>`, and the health result. Generated projects turn on Cache Components (check `next.config.ts`), so data read at request time goes in its own async server component (`src/components/health/ApiStatus.tsx`) rendered inside `<Suspense>`; the fallback is the loading state. `ApiStatus` catches only `ApiError` and passes `null` on; anything else reaches `error.tsx`. A presentational `src/components/health/HealthStatus.tsx` renders both states as `role="status"` text: up, or not answering with how to start the API.
- Lint config: create-next-app with `--no-eslint` writes none, so create `.oxlintrc.json` from the setup-guardrails [Oxlint reference](../../setup-guardrails/references/frontend-oxlint-config.md); do not copy another frontend's config.
- Route files and icon: frontend-nextjs rule 6, with the starting files in [launch](../../frontend-nextjs/references/launch.md#starting-files). The icon is a simple mark in the token colours, drawn as paths; the report says to replace it with the product's own.
- Tokens in `src/app/globals.css` ([tokens](../../ui-design/references/tokens.md)): a 4px `--spacing`, and `paper`, `ink`, `ink-2` colours for light and dark through `prefers-color-scheme`, with no pure black or white. Neutral values: the product's direction (ui-design rule 60) is the user's to choose later, and the report says so. Components use the token classes (`bg-paper`, `text-ink`), never a literal colour.
- Tests by role: `HealthStatus` in both states, and the API client with only `fetch` faked (success, the error shape, no answer). `vitest.config.ts` with the React plugin, the `@` alias and `environment: "jsdom"`; import `describe`, `it`, `expect` and `vi` from `vitest` instead of turning on globals, and register Testing Library's `cleanup` in `afterEach` in the setup file next to `@testing-library/jest-dom/vitest`.

## Connect

- The API client reads `NEXT_PUBLIC_API_URL`, default `http://localhost:8000`. It is a public address, not a secret.
- `<folder>/.env.example` holds it. The generated `.gitignore` ignores `.env*`; add `!.env.example` so the example is committed.

## Run

In the folder: `npm run dev` serves http://localhost:3000. A second Next.js frontend uses the next port: make its `dev` script `next dev -p 3001` and its `start` script `next start -p 3001`.

## Verify

- In the folder: `npm test`, `npx tsc --noEmit` and `npm run build` pass. After setup-guardrails, if `install.mjs` warned about `tsconfig.json`, add `"tools/oxlint"` and `"tools/guardrails"` to its `exclude` first.
- With the API stopped, the home page says the API is not answering; with it running, that it is up. `/nope` shows the site's own 404 page, and `/icon.svg` answers 200.
- The full check passes: Oxlint, the suppression and public-env checkers, tsc, `check-route-files` and `check-css-colours`, all with an empty baseline.
