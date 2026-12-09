# NoCorners website: design

Status: built (PR #20). The decisions below are the original ones; what changed since is listed first.

## Changes since approval

- **Hosting:** Vercel, not GitHub Pages. The `basePath` and the Pages workflow were removed; the site is served from the root of its domain. In Vercel set the project's Root Directory to `site`.
- **Fonts:** body text is Instrument Sans (the serif Newsreader was dropped); headings stay Bricolage Grotesque and commands stay JetBrains Mono.
- **Themes:** light and dark, with a toggle that remembers the choice (the first version had no dark mode).
- **Wording:** plain language and "AI agents" instead of "Claude Code" in the copy. The two `/plugin` commands are for Claude Code; `npx skills add snui1s/NoCorners` is offered for other agents, labelled as the rules only.

## Intent

A one-page website for NoCorners. It has two jobs: tell a visitor what the rules are in rough terms, and get them to install. It is also a test of the project: the site is built by Claude using the NoCorners skills and guardrails, so the result shows whether they hold up on a real task.

## Goals

- One page, six parts in this order: hero with install button, how it works (skill vs hook), six skills, measured results, install, maker's note.
- Direction: **Editorial** (chosen from three full mockups, option C). One column, very large headline, hairlines instead of boxes, Bricolage Grotesque for all headings, a serif body font (Newsreader), JetBrains Mono for commands and output.
- Signature moment (rule 61): the three result figures show the raw run count on hover or focus (`16 of 24`).
- Real data only (rule 62): the check output comes from running `check_suppressions.py`; the results come from `README.md` and `evals/results/`.
- Call to action: copy the two `/plugin` commands, and a Download ZIP link to the GitHub archive of `main`.

## Non-goals

- No blog, docs site, pricing, sign-up, analytics or cookie banner.
- No testimonials, logos or user counts. The project has none.
- No dark mode in the first version.

## Constraints

- Follows the repo's own `ui-design` rules (tokens for colour, radius and motion; 44px targets; focus ring; reduced motion; `tabular-nums`; fits 360px) and its guardrails (`tsc`, lint, no suppressions).
- Result numbers must match `README.md`: Sonnet 8 tasks, 72 runs (67 / 96 / 100%); Haiku 11 tasks, 99 runs (79 / 82 / 88%). Say that three runs per cell is a direction, not significance.
- The site must not claim anything the repo does not do.

## Approaches

1. **Next.js (App Router) + Tailwind, static export, in `site/`.** Same stack the skills target, so the site tests them. Output is plain files, no server. *Recommended.*
2. **One hand-written HTML file.** Smallest and fastest, but it tests nothing about the Next.js and Tailwind skills.
3. **Astro or similar.** Good for content pages, but a stack the skills do not cover.

My pick is 1: the user asked for the site in order to learn whether the skills are good, and only approach 1 exercises them.

## Decisions (mine, to be confirmed)

- `site/` folder in this repo, separate `package.json`, `output: "export"`.
- Fonts through `next/font`: Bricolage Grotesque (800), Newsreader (400, 600), JetBrains Mono (400).
- Hosting is the owner's to set up (Vercel, Root Directory `site`); no deploy workflow lives in the repository.
- Language: English only for v1. The skills are English and so is the install audience.

## Left to the builder

Component split, exact copy edits within the facts above, the Tailwind token names, test setup, and the Pages workflow details.
