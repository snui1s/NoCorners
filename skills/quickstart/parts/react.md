# Part: react

A React single-page app in TypeScript, built with Vite, styled with Tailwind. Rules: [frontend-react](../../frontend-react/SKILL.md) and [ui-design](../../ui-design/SKILL.md).

## Kind

frontend

## Folder

`web/` (or `admin/` when it is the second frontend).

## Generate

1. Needs `node` and `npx`. The skill checks them before any part is generated; Node.js installs from https://nodejs.org.
2. Check the flags with `npm create vite@latest -- --help`, then from the project root run it with every answer given: `npm create --yes vite@latest <folder> -- --template react-ts --no-interactive --no-immediate --no-eslint --no-devtools`. `--yes` lets npm fetch `create-vite` without asking. The template already lints with Oxlint and has its own `.oxlintrc.json`; setup-guardrails merges into it.
3. In the folder: `npm install`, then `npm i -D tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom`. Add the Tailwind plugin to `vite.config.ts` with `server: { port: 5173, strictPort: true }`, and the scripts `"test": "vitest run"` and `"typecheck": "tsc -b"`.
4. Add `vitest.config.ts` next to `vite.config.ts`: `defineConfig` from `vitest/config` with the React plugin and `test: { environment: "jsdom", setupFiles: ["./src/test/setup.ts"] }`. Leave `globals` off; tests import `describe`, `it`, `expect` and `vi` from `vitest`. `src/test/setup.ts` imports `@testing-library/jest-dom/vitest` and registers Testing Library's `cleanup` in `afterEach`, which it cannot do by itself without globals.

## Shape it

Read frontend-react [data-and-state](../../frontend-react/references/data-and-state.md) and [testing](../../frontend-react/references/testing.md) first. The template's compiler settings matter: `tsconfig.app.json` includes only `src/`, and `erasableSyntaxOnly` rules out parameter properties and enums.

- Remove the demo: `src/App.css`, `src/assets/`, `public/icons.svg`, and the demo markup in `App.tsx`. Replace `public/favicon.svg` with a simple mark in the token colours, drawn as paths (the report says to replace it with the product's own). In `index.html`, give the page its real `<title>` and a `<meta name="description">`. Rewrite `README.md` as one paragraph: what the folder is, how to run it, the env variable.
- `src/main.tsx` looks up `#root` and throws a clear error when it is missing, instead of the template's non-null assertion (the guardrails reject `!`).
- Folders follow [frontend-react components](../../frontend-react/references/components.md): UI by feature in `src/components/<feature>/`, each component in its own file with its test beside it, and the API client in `src/lib/api-client/`. The skeleton's one feature is `health`, so its UI goes in `src/components/health/`; every later feature copies that shape. No `hooks/` or `utils/` grab-bag folders: a hook or helper that belongs to one feature lives in that feature's folder.
- API client, the only module that calls the backend: `src/lib/api-client/types.ts` with `Health` and `ErrorBody` mirroring the API's schemas, and `src/lib/api-client/index.ts` with the base URL, an `ApiError` class with `status` and `code` fields assigned in its constructor (`unreachable` when no answer came back), a private `get<T>(path)`, and `getHealth()`.
- Loading data without `fetch` in an effect: `src/components/health/useHealthRequest.ts` exports `useHealthRequest()`, which keeps the request promise in state (`useState(loadHealth)`) and returns `{ request, check }`; `loadHealth` turns an `ApiError` into `null` and lets anything else through. Call it in `App`, outside `<Suspense>`: a component that suspends before it mounts loses its state, so it cannot own its own request. `src/components/health/ApiStatus.tsx` inside `<Suspense>` reads it with `use(request)` and shows `src/components/health/HealthStatus.tsx` (both states as `role="status"` text) and a "Check again" button that calls `check`. The fallback is the loading state.
- Tokens in `src/index.css` ([tokens](../../ui-design/references/tokens.md)): a 4px `--spacing`, and `paper`, `ink`, `ink-2` colours for light and dark through `prefers-color-scheme`, with no pure black or white. Neutral values: the product's direction (ui-design rule 60) is the user's to choose later. Put `bg-paper text-ink` on `<body>` in `index.html` rather than writing a CSS rule.
- Tests by role: `HealthStatus` in both states, the API client with only `fetch` faked, and `App` through loading, not answering, and "Check again" to up. The test controls when `fetch` answers. Render, each answer and the click each go inside `await act(async () => ...)`: React resumes a suspended render from the act queue, and Testing Library's `userEvent` wraps clicks in a synchronous act that loses it. After resolving a response, let one macrotask pass inside the same `act` so its body is read. The setup file lives under `src/` so the app's tsconfig, which includes only `src/`, sees the jest-dom matcher types.

## Connect

- The API client reads `import.meta.env.VITE_API_URL`, default `http://localhost:8000`. It is a public address, not a secret.
- `<folder>/.env.example` holds it. The template's `.gitignore` does not ignore `.env`; the root `.gitignore` does.

## Run

In the folder: `npm run dev` serves http://localhost:5173. A second Vite frontend uses the next port: `server: { port: 5174, strictPort: true }`.

## Verify

- In the folder: `npm test`, `npx tsc -b` and `npm run build` pass.
- In a browser, with the API running, the page says it is up; stop the API, press "Check again", and it says the API is not answering. The API's CORS answer names `http://localhost:5173`.
- The full check passes: Oxlint with the merged config, the suppression, public-env and CSS colour checkers and `tsc -b`, all with an empty baseline. A single-page app has no route files, so `check-route-files` does not apply.
