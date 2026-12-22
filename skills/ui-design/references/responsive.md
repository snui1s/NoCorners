# Responsive

- Design for the phone first, then add `tablet:` and `wide:` variants. Define named screen variants once (for example phone up to 560px, tablet up to 820px, wide above) and use those names, not raw pixel breakpoints in components.
- A `touch:` variant (coarse pointer) enlarges targets and removes hover-only behaviour.
- Input font size is 16px or more on touch screens; smaller makes iOS zoom the page.
- Large headings and section gaps start at a phone size and grow with `clamp()` or `tablet:`/`wide:` variants (craft rule 20); a fixed `text-[100px]` or `py-[200px]` breaks a 360px screen.
- No fixed widths that overflow a 360px screen. Test at 360px, 768px and a wide desktop.
- Tables become stacked cards or scroll inside their own container; never scroll the whole page sideways.
- Reserve space for images and loaded content to avoid layout shift (craft rule 30).
- Camera and file inputs work from the phone browser; do not require a native app for basics.
- Dialogs fit the viewport and scroll inside; on phones they may become full-screen sheets.

## Checklist

Check only what this change touched. Mark each line pass, fixed, or not applicable; a line you could not check (it needs a browser or a real phone) is "not checked", never a pass. Report as [SKILL.md](../SKILL.md) says.

- [ ] Styles start at phone size and widen with the named screen variants.
- [ ] Touch devices get larger targets and no hover-only behaviour.
- [ ] Inputs are 16px or larger on touch screens.
- [ ] Headings and section gaps grow from a phone size.
- [ ] Nothing overflows at 360px; also looked at 768px and a wide desktop.
- [ ] Tables stack or scroll in their own box, never the whole page.
- [ ] Images and loaded content reserve their space.
- [ ] Camera and file inputs work in the phone's browser.
- [ ] Dialogs fit the screen and scroll inside.
