export type FigureData = { percent: number; raw?: string };

export type Result = {
  model: string;
  tasks: number;
  runs: number;
  bare: FigureData;
  skills: FigureData;
  guardrails: FigureData;
};

export const VERSION = "0.3.0";

export const RESULTS: { sonnet: Result; haiku: Result } = {
  sonnet: {
    model: "Sonnet",
    tasks: 8,
    runs: 72,
    bare: { percent: 67, raw: "16 of 24 runs" },
    skills: { percent: 96, raw: "23 of 24 runs" },
    guardrails: { percent: 100, raw: "24 of 24 runs" },
  },
  haiku: {
    model: "Haiku",
    tasks: 13,
    runs: 117,
    bare: { percent: 76, raw: "29 of 38 runs" },
    skills: { percent: 79, raw: "31 of 39 runs" },
    guardrails: { percent: 90, raw: "35 of 39 runs" },
  },
};

// T12 on Haiku, 2026-12-11: runs that left out the site's own 404 and error pages before it went live.
export const LAUNCH_FILES_MISSED = { withoutChecks: "6 of 6", withChecks: "0 of 3" } as const;

export const INSTALL = {
  marketplace: "/plugin marketplace add snui1s/NoCorners",
  plugin: "/plugin install nocorners@nocorners",
  setup: "/nocorners:setup",
  newProject: "/nocorners:new nextjs fastapi",
  skills: "npx skills add snui1s/NoCorners",
  zip: "https://github.com/snui1s/NoCorners/archive/refs/heads/main.zip",
  repo: "https://github.com/snui1s/NoCorners",
} as const;

export const SKILLS: { name: string; summary: string }[] = [
  { name: "no-shortcuts", summary: "Fix the cause. Never switch a warning off without a clear reason. Stay inside what was asked." },
  { name: "setup-guardrails", summary: "Sets up the automatic checks in your project." },
  { name: "cut-code", summary: "Removes unused code that a tool can remove safely, with a backup, and puts it all back if your tests fail." },
  { name: "audit-code", summary: "Reads any project and lists unused code and sloppy code, without changing it." },
  { name: "quickstart", summary: "Starts a new project that already follows the rules: Next.js, React or FastAPI, alone or together." },
  { name: "backend-fastapi", summary: "How to organise a Python API: clear layers, one place that decides who may do what, one way to report errors." },
  { name: "frontend-react", summary: "How to build React screens: one place that talks to the server, and no secrets in code the browser downloads." },
  { name: "frontend-nextjs", summary: 'Next.js habits: do the work on the server first and keep browser-side code small.' },
  { name: "ui-design", summary: "96 design rules: colours, spacing, motion, phone screens, Thai text." },
];

const SEP = String.fromCharCode(92);

export const CHECK_OUTPUT: string[] = [
  "$ python check_suppressions.py app/a.py",
  `app${SEP}a.py:1: noqa needs a specific rule code`,
  `app${SEP}a.py:2: noqa needs a reason after ' -- '`,
  `app${SEP}a.py:3: type:ignore needs a reason after ' -- '`,
  "exit 1",
];
