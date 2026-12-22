# Accessibility floor

These are requirements, not polish.

- **Contrast:** 4.5:1 for normal text, 3:1 for large text and UI borders, in light and dark.
- **Keyboard:** everything works with the keyboard. One visible focus style for the whole app (`:focus-visible`, a 2px ring in the brand colour). Do not remove outlines.
- **Targets:** every touch target is at least 44x44px. A smaller visible control gets the rest from padding or a `::after` hit area.
- **Semantics:** use the right element first (`button`, `a`, `dialog`, `select`, `input` with a `label`). Add `role` and `aria-*` only when no element fits. Icon-only buttons have an `aria-label`. Toggles use `aria-pressed`.
- **Image text:** every image has an `alt`. Write what the image tells the reader, not what it is: "Sales doubled from May to June", not "Chart" or a file name. A picture that adds nothing, or repeats the text beside it, gets `alt=""` so a screen reader skips it. An image that is the only content of a link or button says what the link or button does. Oxlint's `jsx-a11y/alt-text` reports a missing `alt`; it cannot judge the words.
- **Heading order:** one `<h1>` per page, and levels go down one at a time (an `<h2>` is followed by an `<h3>`, not an `<h4>`). Pick the level from the structure and the size from the type tokens; never pick a level because of how big it looks.
- **Dialogs:** native `<dialog>` with `showModal()` gives focus containment, Escape and focus return for free.
- **Announcements:** error messages use `role="alert"`; passive status uses `role="status"`.
- **Motion:** under `prefers-reduced-motion: reduce` handle motion in tiers: remove large movement, soften small slides to a short fade, keep fades, colour changes, focus rings and loading indicators (rules 63–67). That covers the shake and slide rules in the craft guidelines.
- **Not colour alone:** status shows an icon or text as well.
- **Language:** set `lang` on the document.
- **Tests:** find elements by role and accessible name, not by class names; the test then proves the structure is accessible.
- **Before launch:** try a screen reader (NVDA or VoiceOver) and an automated checker (axe) in CI.

## Checklist

Check only what this change touched. Mark each line pass, fixed, or not applicable; a line you could not check (it needs a browser or a real phone) is "not checked", never a pass. Report as [SKILL.md](../SKILL.md) says.

- [ ] Text contrast is 4.5:1, and 3:1 for large text and UI borders, in both themes.
- [ ] Everything works from the keyboard, with a visible focus ring.
- [ ] Touch targets are at least 44x44px.
- [ ] The right element is used; icon-only buttons have an `aria-label`, toggles `aria-pressed`.
- [ ] Every image has an `alt` that says what it tells the reader, or `alt=""`.
- [ ] One `<h1>`, and heading levels do not skip.
- [ ] Dialogs are native `<dialog>` with `showModal()`.
- [ ] Errors use `role="alert"`, passive status `role="status"`.
- [ ] Reduced motion is handled in tiers.
- [ ] No state is shown by colour alone.
- [ ] `lang` is set on the document.
- [ ] Tests find elements by role and name.
- [ ] Before launch: a screen reader was tried, and axe runs in CI.
