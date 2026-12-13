// The releases in CHANGELOG.md at the repository root, newest first. releases.test.ts fails when the two differ.
// Item text keeps the changelog's Markdown: **bold**, `code` and (#N) pull request numbers.
export type Release = {
  version: string;
  date: string;
  summary: string;
  groups: { title: string; items: string[] }[];
};

export const RELEASES: Release[] = [
  {
    "version": "0.2.0",
    "date": "2026-12-13",
    "summary": "Everything merged since the plugin was first versioned (#5 to #28).",
    "groups": [
      {
        "title": "New",
        "items": [
          "**`/nocorners:new`** (`quickstart` skill) starts a project in an empty folder from parts: `nextjs`, `react` (Vite) and `fastapi`, alone or together. It runs each stack's generator at its latest version and shapes the result with the other skills. It installs the guardrails, and the full check passes with an empty baseline (#28).",
          "**`frontend-react`** for any React framework, with a check for secret-looking names under every framework's client env prefix (#16).",
          "**`ui-design`** gained UX principles, visual identity, motion, mobile web and Thai text rules (#9, #17, #19).",
          "**Launch checks:** `check-route-files.mjs` fails a Next.js app with no 404, error, global error or icon files. `frontend-nextjs` has a launch checklist and creates these files with the root layout (#22, #27).",
          "**Stylesheet colours:** `check-css-colours.mjs` reports a literal colour in a CSS declaration (#24).",
          "**Staying in scope:** when the Stop hook fails in a file the session never edited, it names the file, and `protect.mjs` asks the user before Claude edits it (#27).",
          "**Asking first:** `protect.mjs` now also asks before a commit, push, merge or pull request change (#12).",
          "**Memory across sessions:** corrections carry over through `docs/corrections.md` (#10).",
          "**Block statistics:** `stats.mjs` (#10).",
          "**Eval suite:** runs bare, skills-only and skills-plus-guardrails arms on 13 trap tasks (#10, #13–#15, #23).",
          "**Website:** for the project (#20, #21, #25)."
        ]
      },
      {
        "title": "Changed",
        "items": [
          "**Baseline:** the baseline ratchet is the default check, with one record per checker (#5). Its file is written only when a count changes, with keys sorted (#26).",
          "**Monorepos:** the guardrails install next to each package (#7). A `fast` hook entry can map folders to commands, so two frontends each lint only their own files (#28).",
          "**Structure test:** it checks every route module, not only files named `routes.py`. Existing queries are counted in `ROUTE_DEBT` instead of skipped (#24).",
          "**Python launcher:** Python checks run through `python.mjs`, which finds an interpreter that works, including on Windows (#18)."
        ]
      },
      {
        "title": "Fixed",
        "items": [
          "NoCorners' own installed tools are no longer reported as the project's debt (#26).",
          "The Python templates pass ruff's default line length and mypy strict. `install.mjs` warns when a `tsconfig.json` would type-check the copied tools (#28).",
          "The example full check runs the structure test (#26)."
        ]
      }
    ]
  },
  {
    "version": "0.1.0",
    "date": "2026-12-03",
    "summary": "First release as a Claude Code plugin: the skills, `/nocorners:setup`, the anti-slop Oxlint rules, and the hooks, including `protect.mjs` asking before an edit to a guardrail file (#4).",
    "groups": []
  }
];
