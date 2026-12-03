---
name: ui-design
description: Visual design and UI craft rules for Next.js + Tailwind apps. Use for any work on how something looks or feels - layout, colour, typography, spacing, animation, dark mode, responsive behaviour, accessibility, buttons, dialogs, forms, loading and empty states, Thai text and fonts. Covers design tokens, no hard-coded colours, touch targets, contrast, motion and 30 craft rules.
---

# UI design

Decide how it looks from tokens and craft rules, not from per-component guesses. Follow [no-shortcuts](../no-shortcuts/SKILL.md) for code quality; hard-coded colours are caught by the `anti-slop-react` lint rule from [setup-guardrails](../setup-guardrails/SKILL.md).

## Before you style anything

1. Read the project's token file (for example `globals.css`) and its shared button styles. Use what exists; add a token only when nothing fits.
2. Look at two existing screens first so the new one matches.

## Core rules

- Colours, radii, shadows and motion durations come from tokens. Never write a literal colour or radius in a component. Reading a token with `color-mix(... var(--x) ...)` is fine. Details: [tokens](references/tokens.md).
- Style with Tailwind utilities in the component. Do not add CSS files or class rules.
- One shared set of button styles; do not invent a new button look.
- Contrast at least 4.5:1 for text in light and dark. Touch targets at least 40px. A visible focus ring on everything focusable. Respect reduced motion. Details: [accessibility](references/accessibility.md).
- Design phone first, then widen. Details: [responsive](references/responsive.md).
- Never convey state by colour alone; pair it with an icon or text.

## Craft guidelines (30 rules)

Read only the part that matches the work in [references/craft-guidelines.md](references/craft-guidelines.md):

| Work | Section |
|---|---|
| Animation, transitions, gestures, press feedback | Part 1: UI Motion and Interaction |
| Fonts, line height, wrapping, numbers in text | Part 2: Typography and Text Layout |
| Radii, borders, alignment, spacing | Part 3: Spatial and Geometry |
| Colour, shadows, dark mode | Part 4: Color and Elevation |
| Hit areas, loading, skeletons, layout shift | Part 5: States, Resilience and Polish |

## Thai text

Set `lang="th"` on the document so the browser breaks Thai words and picks the right font. Use a Thai-capable font (for example Noto Sans Thai) with a Latin font for English and digits, loaded with `next/font` so users do not call a third party at runtime. Thai needs more line height than Latin; check tone marks are not clipped.
