# Accessibility floor

These are requirements, not polish.

- **Contrast:** 4.5:1 for normal text, 3:1 for large text and UI borders, in light and dark.
- **Keyboard:** everything works with the keyboard. One visible focus style for the whole app (`:focus-visible`, a 2px ring in the brand colour). Do not remove outlines.
- **Targets:** every touch target is at least 44x44px. A smaller visible control gets the rest from padding or a `::after` hit area.
- **Semantics:** use the right element first (`button`, `a`, `dialog`, `select`, `input` with a `label`). Add `role` and `aria-*` only when no element fits. Icon-only buttons have an `aria-label`. Toggles use `aria-pressed`.
- **Dialogs:** native `<dialog>` with `showModal()` gives focus containment, Escape and focus return for free.
- **Announcements:** error messages use `role="alert"`; passive status uses `role="status"`.
- **Motion:** under `prefers-reduced-motion: reduce` handle motion in tiers: remove large movement, soften small slides to a short fade, keep fades, colour changes, focus rings and loading indicators (rules 63–67). That covers the shake and slide rules in the craft guidelines.
- **Not colour alone:** status shows an icon or text as well.
- **Language:** set `lang` on the document.
- **Tests:** find elements by role and accessible name, not by class names; the test then proves the structure is accessible.
- **Before launch:** try a screen reader (NVDA or VoiceOver) and an automated checker (axe) in CI.
