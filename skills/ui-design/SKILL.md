---
name: ui-design
description: Visual design and UI craft rules for Next.js + Tailwind apps. Use for any work on how something looks or feels - layout, colour, typography, spacing, animation, dark mode, responsive behaviour, accessibility, buttons, dialogs, forms, loading and empty states, Thai text and fonts. Covers design tokens, no hard-coded colours, touch targets, contrast, motion, 30 craft rules, 19 UX principles (hierarchy, one primary action, cognitive load, the five UI states, error prevention, undo, microcopy), 26 motion rules (reduced motion in tiers, performance, timing, state changes, whether to animate at all, hover and focus), 8 mobile web rules (hover, viewport units, input zoom, tap feedback, safe areas), 13 visual identity rules for new screens (choosing a direction, type pairing, no decorative gradients, landing pages, honest copy), and Thai text set-up.
---

# UI design

Decide how it looks from tokens and craft rules, not from per-component guesses. Follow [no-shortcuts](../no-shortcuts/SKILL.md) for code quality; hard-coded colours are caught by the `anti-slop-react` lint rule from [setup-guardrails](../setup-guardrails/SKILL.md).

## Before you style anything

1. Read the project's token file (for example `globals.css`) and its shared button styles. Use what exists; add a token only when nothing fits.
2. Look at two existing screens first so the new one matches.
3. A new product or screen has no look to match: pick a direction first (rule 60 in [visual-identity](references/visual-identity.md)).
4. A new site is more than its screens. Read the [launch checklist](../frontend-nextjs/references/launch.md) in frontend-nextjs too (404 page, error page, icon, share image), so the look covers those pages and none is forgotten.

## Core rules

- Colours, radii, shadows, motion durations and easing come from tokens, including the values the craft guidelines give. Never write a literal colour or radius in a component. Reading a token with `color-mix(... var(--x) ...)` is fine. Details: [tokens](references/tokens.md).
- Style with Tailwind utilities in the component. Do not add CSS files or class rules. The few global rules the craft guidelines need (rules 5 and 7) go once in `globals.css`, inside `@layer base`.
- One shared set of button styles; do not invent a new button look.
- Contrast at least 4.5:1 for text in light and dark. Touch targets at least 44x44px. A visible focus ring on everything focusable. Respect reduced motion. Details: [accessibility](references/accessibility.md).
- Design phone first, then widen. Details: [responsive](references/responsive.md).
- Never convey state by colour alone; pair it with an icon or text.

## Before you finish: verify and fix every item

Go through the core list below for every UI change. Then open the `## Checklist` at the end of each reference file that matches the work, and go through its lines too. Skip files that do not match; every numbered rule is on exactly one of those lists. If an item fails in your code, fix it before you reply.

Do not print the lists. End your reply with one line (one for all skills together, see [scope-and-done](../no-shortcuts/references/scope-and-done.md#report-the-checklists)) that says what was checked, and name every item you could not check: `Checklists: ui-design core, ux-principles, mobile. 38 pass, 2 fixed (14, 35), 9 not applicable. Not checked: 92 (needs a real phone).` Never count an item as a pass without looking at the code or the screen for it.

### Core list

1. At most one primary button per screen, dialog or card (rule 31).
2. Hierarchy reads from size, weight and contrast; at most 3 font weights; same-level headings share one size (rules 32, 33).
3. Data and input components have all five states: ideal, empty, loading skeleton, long-text and missing-image edge, error with a fix (rule 45).
4. Touch targets 44x44px; destructive actions sit away from confirm; on a phone the main action is within thumb reach (rules 28, 39).
5. Feedback within 400ms: pressed or pending state at once (rule 40).
6. Forms: steps or groups of 3–4 fields, validation on blur, submit stays enabled (rules 36, 46).
7. Reversible actions use Undo; confirm only what cannot be undone (rule 47).
8. Status colours only for status; accent only for the main action (rules 42, 43).
9. Grouping by whitespace, with a smaller gap inside a group than around it; no card inside a card; nested radii are concentric (rules 18, 21, 36).
10. Buttons name their result; key words come first (rules 48, 49).
11. Dynamic numbers use `tabular-nums`; images and embeds reserve their space (rules 27, 30). Every image has a useful `alt`, or `alt=""` if decorative; heading levels do not skip ([accessibility](references/accessibility.md)). The current page is marked in the navigation (rule 41).
12. Fits a 360px screen: large type and gaps grow with `clamp()` or screen variants (rule 20).
13. Tokens and elevation: no raw colour values. Light mode separates layers with surface contrast and a hairline border; a faint layered shadow only on floating layers (dropdown, dialog, toast), never a default `shadow-lg` on cards. Dark mode lightens higher surfaces (rules 22, 24–26, 44).
14. New screens and products only: a direction chosen; fonts paired, not Inter or the system font alone; no pure `#000`/`#FFF` text or page; no decorative gradient or glow; no filler decoration or fake window frame; specific copy, with numbers and names real or marked as sample (rules 50–52, 55, 60, 62).
15. Motion added or changed: reduced motion handled in tiers, not one `animation: none` rule; movement uses `transform` and `opacity` (never `top`, `left`, `width`, `height` or `box-shadow` directly); durations are tokens in the 100–250ms band for a response; exits are shorter than entrances and use `ease-out` (rules 63, 68, 73, 74); it needed to animate at all (rules 77, 78).
16. Used on a phone: every link and button changes on hover and on `:focus-visible` (rules 93–96), hover rules inside `(hover: hover) and (pointer: fine)`; `dvh` or `svh`, not `100vh`; inputs 16px or larger and zoom never disabled; pressed state on `:active`; fixed edges respect safe areas (rules 85–89).
17. A public page: the speed targets in the [launch checklist](../frontend-nextjs/references/launch.md) were measured on a production build, or reported as not measured.

## Craft guidelines (30 rules)

Open [references/craft-guidelines.md](references/craft-guidelines.md) when writing a component's look or motion, and read the part that matches:

| Work | Section |
|---|---|
| Animation, transitions, gestures, press feedback | Part 1: UI Motion and Interaction |
| Fonts, line height, wrapping, numbers in text | Part 2: Typography and Text Layout |
| Radii, borders, alignment, spacing | Part 3: Spatial and Geometry |
| Colour, shadows, dark mode | Part 4: Color and Elevation |
| Hit areas, loading, skeletons, layout shift | Part 5: States, Resilience and Polish |

## UX principles (rules 31-49)

Open [references/ux-principles.md](references/ux-principles.md) when laying out a screen, a form or a flow, and read the part that matches:

| Work | Section |
|---|---|
| Buttons on a screen, type scale, where the eye goes | Part 6: Hierarchy and Focal Point |
| Menus, long forms, settings, defaults | Part 7: Cognitive Load and Decisions |
| Button placement, destructive actions, response time, navigation conventions | Part 8: Ergonomics and Interaction |
| Accent and status colours, surfaces, elevation | Part 9: Colour Architecture and Surfaces |
| Empty, loading, edge and error states, validation, undo vs confirm | Part 10: States and Error Prevention |
| Button labels, headings, error text | Part 11: Microcopy and Scannability |

## Visual identity (rules 50-62)

For new products, new screens and landing pages. In an existing project keep its look; do not restyle it. Open [references/visual-identity.md](references/visual-identity.md) and read the part that matches:

| Work | Section |
|---|---|
| Choosing a direction first, a signature detail, real copy and data | Part 14: Direction and Honesty |
| Fonts, colour ends, gradients, display type, spacing rhythm, decoration | Part 12: Identity |
| Hero, bento grid, section breaks, closing section | Part 13: Landing Pages and Marketing |

## Motion (rules 63-96)

Open [references/motion.md](references/motion.md) when adding or changing an animation, and read the part that matches:

| Work | Section |
|---|---|
| Reduced motion: what to remove, soften or keep | Part 15: Reduced Motion |
| Smooth animation: shadows, layout changes, `will-change` | Part 16: Performance |
| How long and which easing, enter and exit, state changes | Part 17: Timing and State |
| Whether to animate at all, interruptible UI, popover origin, stagger and exits, cheap frames | Part 18: Motion Judgement |
| What a link or button does on hover and keyboard focus, content that appears on hover | Part 20: Hover and Focus |

## Mobile web (rules 85-92)

Open [references/mobile.md](references/mobile.md) when a screen will be used on a phone (hover, viewport height, inputs, tap feedback, notches, scrolling). It is one part, Part 19: Mobile Web.

## Thai text

Set `lang="th"`, use a Thai font loaded with `next/font`, and give Thai more line height than Latin: about 1.6 for body text (1.7 for a looped font). Looped and loopless fonts, line height per font, wrapping and symbols are in [references/thai-text.md](references/thai-text.md); read it for any Thai interface.
