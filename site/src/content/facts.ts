export type FigureData = { percent: number; raw?: string };

export type Result = {
  model: string;
  tasks: number;
  runs: number;
  bare: FigureData;
  skills: FigureData;
  guardrails: FigureData;
};

export const VERSION = "0.1.0";

export const RESULTS: { sonnet: Result; haiku: Result } = {
  sonnet: {
    model: "Sonnet",
    tasks: 8,
    runs: 72,
    bare: { percent: 67, raw: "16 of 24 avoided and done" },
    skills: { percent: 96, raw: "23 of 24 avoided and done" },
    guardrails: { percent: 100, raw: "24 of 24 avoided and done" },
  },
  haiku: {
    model: "Haiku",
    tasks: 11,
    runs: 99,
    bare: { percent: 79 },
    skills: { percent: 82 },
    guardrails: { percent: 88 },
  },
};

export const INSTALL = {
  marketplace: "/plugin marketplace add snui1s/NoCorners",
  plugin: "/plugin install nocorners@nocorners",
  zip: "https://github.com/snui1s/NoCorners/archive/refs/heads/main.zip",
  repo: "https://github.com/snui1s/NoCorners",
} as const;

export const SKILLS: { name: string; summary: string }[] = [
  { name: "no-shortcuts", summary: "Suppress only with a rule code and a reason. Stay inside the request." },
  { name: "setup-guardrails", summary: "Installs lint, types, hooks, CI and the baseline." },
  { name: "backend-fastapi", summary: "Routes call services. One access chokepoint, one error shape." },
  { name: "frontend-react", summary: "One API client. No fetch in useEffect. No secret in a public env name." },
  { name: "frontend-nextjs", summary: 'Server components first, a small "use client" boundary.' },
  { name: "ui-design", summary: "92 rules: tokens, five states, contrast, motion, mobile, Thai text." },
];

const SEP = String.fromCharCode(92);

export const CHECK_OUTPUT: string[] = [
  "$ python check_suppressions.py app/a.py",
  `app${SEP}a.py:1: noqa needs a specific rule code`,
  `app${SEP}a.py:2: noqa needs a reason after ' -- '`,
  `app${SEP}a.py:3: type:ignore needs a reason after ' -- '`,
  "exit 1",
];
