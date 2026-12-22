# Visual Identity

Rules 50–62, continuing [ux-principles](ux-principles.md). They keep a new screen from looking like the average of every SaaS template. Rules marked *guideline* cannot be checked exactly; use them as a direction, not a pass/fail test.

**Start with rule 60 (Part 14): pick a direction.**

**Scope:** new products, new screens and landing pages. In an existing project the project's fonts, palette and layout win (see "Before you style anything" in `SKILL.md`); do not restyle it to apply these rules.

## Part 12: Identity

50. **Type Pairing:**
    * A new product uses a display font with some character, a body font that reads easily, and a monospace for technical data, numbers and labels. Not Inter, Roboto or the system stack as the only font.
    * Load them through `next/font`, check they cover every language shown (Thai needs its own font, see [thai-text](thai-text.md)), and keep the whole set within three weights (rule 33).
    * The monospace is the one font that need not cover Thai: it carries numbers, code and timestamps, and Thai set in it falls back to the body font (see [thai-text](thai-text.md), which also lists Thai serif fonts for the editorial direction).
    * An existing project keeps its fonts. Never swap them unasked.

51. **Tinted Ends:**
    * Text is not pure `#000000` and the page background is not pure `#FFFFFF`. Use tinted values, for example `#141413` on `#FAF9F6`. In dark mode the page is not pure black either.
    * A card or floating surface may be white on a tinted page (rule 44). This extends rule 24.

52. **No Decorative Gradients or Glow:**
    * No decorative gradient fills or gradient text (purple-to-blue above all, but orange-to-pink is no better), and no ambient glow behind cards or buttons.
    * A gradient is allowed when it carries information (a chart scale, a heat map) or keeps text readable over an image (a scrim, built from tokens).
    * Separate layers with surface contrast and hairlines (rule 44).

53. **Display Type Setting (Latin only):**
    * Large display headings (about `4rem` and up, one or two lines): `line-height` `0.95`–`1.05` and `letter-spacing` `-0.02em` to `-0.03em`. This is below rule 11's range on purpose; rule 11 stays the default for everything else.
    * Small labels above a heading or on a data field: `12px`, uppercase, `letter-spacing` `0.06em`–`0.08em`.
    * Do not use these for Thai. It needs more line height (see [thai-text](thai-text.md)), has no uppercase, and small Thai is hard to read, so Thai labels stay at body size.

54. **Rhythm By Role:**
    * A gap between sections is larger than a gap inside a card (rule 18). Radius comes from the tokens by role (control, card, dialog), not one value everywhere. A container nested in another gets the inner token plus the padding (rule 21).
    * The same `p-6 gap-6 rounded-xl` on every element is the template look.

55. **No Filler Decoration:**
    * Three columns of icons in pastel circles with two lines of text, and flat cartoon vector art, say nothing. Use an icon when it carries meaning (a status, an action). An icon in front of every heading and every button is the same filler. Show the real product or real data instead.
    * These are the template look too: frosted glass panels stacked for effect, an uppercase eyebrow label with a glowing dot, and a row of three cards numbered 01 / 02 / 03 whose text is all the same length.
    * A drawn screen inside a fake window frame (three coloured dots) is filler. Show a real screenshot, or real output, without the frame.
    * A light illustration in an empty state (rule 45) is fine.
    * Test: remove the decoration. If the page says the same thing, delete it.

## Part 13: Landing Pages & Marketing *(guidelines)*

These are the moves of the product direction (rule 60). Another direction sets its own.

56. **Asymmetric Hero:**
    * The headline and the one primary button (rule 31) sit left, with a short line under the button that lowers worry (no card needed, cancel any time).
    * The other side shows the real product: a UI the visitor can try, or a true screenshot. Not stock art.
    * Do not centre every section down the page (rule 14).

57. **Purposeful Bento Grid:**
    * Use a bento grid only for cells that show real UI or respond to the visitor. A cell that is only an icon and text is filler (rule 55).
    * Cells differ in size (for example 70/30) and in surface (a dark code cell beside a pale document cell).

58. **Section Transitions:**
    * Separate sections with a hairline or a change in density (a dense table after an airy statement), not the same `py-24 max-w-6xl mx-auto` wrapper repeated.

59. **Closing Section:**
    * End with large type on the page background, not a gradient banner, and a short note from the maker, such as the current version.

## Part 14: Direction & Honesty

60. **Aesthetic Direction** *(guideline)*:
    * Before designing a new product or surface, pick one direction and say it in one line. Part 12 holds in every direction.
    * **Product:** the landing moves of rules 56–59.
    * **Editorial:** a serif display font, sharp rules, pacing by whitespace instead of boxes.
    * **Utilitarian:** high density, visible table and grid lines (rule 36 is about grouping, not data), tabular numbers and mono, nothing wrapped in a card.
    * **Warm / tactile:** paper-toned background, ink colours. Here, and only here, a very faint grain (3% opacity or less) or a 1px light edge on top of a surface (`inset 0 1px 0`) is allowed. Make it from tokens and keep contrast unchanged. Rules 44, 52 and 55 still apply.
    * Where the project already has a look, that look is the direction.

61. **Signature Moment** *(guideline)*:
    * One or two details per page or flow that the maker plainly cared about: a tab or selection indicator that moves with a weight of its own, a live element the visitor can try on the home page, an unusual way to set out numbers or tags. The press feedback of rule 2 is the baseline for every button, not a signature.
    * More than two is decoration (rule 55). Never put one in a form or on a screen where the user is trying to finish a task.

62. **Honest Copy & Data:**
    * Do not invent numbers, customer logos, testimonials or names to fill a layout. Use real data, or sample data that looks real and is marked as sample: `428 ms`, `updated 3 minutes ago`, not `10,000+ teams`, `John Doe` or `Acme Corp`. A real figure, such as a measured uptime, is fine.
    * Filler phrases say nothing, in English ("Unlock your potential", "Seamless", "Supercharge") or in Thai ("ปลดล็อกศักยภาพ", "ครบจบในที่เดียว"). Say what the product does (rule 48).
    * Sentence shapes that fit any product are filler too: "No X, no Y, no Z. Just …", a two-part headline whose second half changes colour, "Elevate your workflow", "Blazing fast". Write a fact only this product has: a size, a time, a format, a limit.

## Checklist

Check only what this change touched. Mark each line pass, fixed, or not applicable; a line you could not check (it needs a browser or a real phone) is "not checked", never a pass. Report as [SKILL.md](../SKILL.md) says.

- [ ] **50** A new product has a paired display, body and mono font, not Inter or the system font alone; an existing one keeps its fonts.
- [ ] **51** Neither text nor the page is pure black or white.
- [ ] **52** No decorative gradient, gradient text or glow.
- [ ] **53** Large Latin headings are set tight; Thai is not.
- [ ] **54** Spacing and radius differ by role, not one value everywhere.
- [ ] **55** No filler: icon-in-a-circle rows, fake window frames, stacked glass, numbered cards of equal text.
- [ ] **56** The hero is asymmetric, with the real product on the other side (product direction).
- [ ] **57** Every bento cell shows real UI or responds; cells differ in size.
- [ ] **58** Sections are separated by a hairline or a change in density, not one repeated wrapper.
- [ ] **59** The page closes with large type on the page background, not a gradient banner.
- [ ] **60** One direction was chosen and said in one line.
- [ ] **61** One or two signature details, none in a form.
- [ ] **62** Numbers, names and quotes are real or marked as sample; no filler phrases.
