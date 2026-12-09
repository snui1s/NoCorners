# UI & Typography Craft Guidelines

A comprehensive set of 30 practical design engineering rules for building clean, tactile, and high-craft user interfaces.

**How to apply the values here.** The colours, durations and easing curves in these rules are the values to put into tokens (see [tokens](tokens.md)), not literals to type into a component. Components use the token: a hairline border is `--border-subtle`, a press lasts `--motion-press`. The CSS these rules need (`:root { interpolate-size }` in rule 5, `.theme-switching *` in rule 7) goes once in `globals.css`, inside `@layer base`. Press feedback (rule 2) goes in the shared button styles, as a Tailwind variant or a rule in that same layer.

## Part 1: UI Motion & Interaction

1. **Entrances:**
   * Start from `scale: 0.97` with `opacity: 0`. Never animate entrances from `scale: 0`.

2. **Buttons (Tactile Feedback):**
   * Scale down slightly while pressed using `button:active { scale: 0.97; }` with `transition: scale var(--motion-press) var(--ease-out);` (`--motion-press` is 150ms; both are tokens, see [tokens](tokens.md)).

3. **Wrong Passwords / Error States:**
   * Shake the input horizontally (`translateX`: `0, -10, 10, -6, 6, -3, 0px` over `360ms`) alongside a red border/state change.
   * *Accessibility Note:* Respect `@media (prefers-reduced-motion: reduce)`.

4. **Steppers & Wizards:**
   * Slide the incoming step from the direction of navigation (left/right) instead of crossfading.

5. **Accordions:**
   * Set `:root { interpolate-size: allow-keywords; }` so `height: auto` animates smoothly without JavaScript height calculations.

6. **GPU-Accelerated Movement:**
   * Always animate `transform` (`translate`, `scale`, `rotate`), never layout properties like `top` or `left`, to avoid expensive browser repaints on every frame.

7. **Theme Switches:**
   * Temporarily disable all CSS transitions during theme toggles (e.g., `.theme-switching * { transition: none !important; }`) so mismatched transition durations don't cause uneven color shifts.

8. **Tooltips:**
   * Apply an open delay only to the *first* tooltip triggered. Once a tooltip is active, show subsequent tooltips instantly as the user hovers across items.

9. **Flicks & Drags (Physics):**
   * On release, hand off momentum to a spring animation that preserves release velocity (e.g., `animate(y, 0, { type: "spring", duration: 0.5, bounce: 0, velocity })`) rather than a fixed-duration easing curve.

10. **Carousels & Overscroll:**
    * Past either boundary, apply progressive resistance (rubber-banding) the further the user pulls, then spring smoothly back into place on release.

Reduced motion, performance, timing and state changes continue in [motion](motion.md), rules 63–84 and 93–96 (hover and focus); phone-specific fixes are in [mobile](mobile.md), rules 85–92.

## Part 2: Typography & Text Layout

11. **Comfortable Line Heights:**
    * Never use the same line height for headings and body copy.
    * **Titles:** `1.1` – `1.3x` (large display headings may go lower, see rule 53; for Thai see [thai-text](thai-text.md))
    * **Body text:** `1.3` – `1.5x`
    * *Rule of thumb:* Larger font sizes require tighter line heights.

12. **Box Padding Balance:**
    * Apply **more horizontal padding than vertical padding** (`padding-inline > padding-block`) when placing text inside containers, compensating for the extra vertical space inherent in line heights `> 1`.

13. **Element Alignment:**
    * **Inline text + text:** Baseline-align (`align-items: baseline`).
    * **Inline text + icons/other elements:** Center-align (`align-items: center`).
    * **Text inside defined shapes (buttons, badges, pills):** Center-align.

14. **Text Alignment Defaults:**
    * Default to **left-align** when in doubt.
    * Never center-align a title while left-aligning the body text beneath it.
    * Avoid center-aligning body copy longer than 2–3 lines.

15. **Optimal Line Length (Measure):**
    * Keep lines under **20 words** (`~60ch–75ch`) for comfortable reading. At standard `~16px` font sizes, never allow text blocks to span the full page width.

16. **Font Weight Contrast:**
    * *"When everything is bold, nothing is bold."* Use Regular (`400`) weight for primary body content to create clear visual hierarchy against bold headings.

17. **Vertical Text Spacing:**
    * Between two different-sized text blocks, use the **height of the smaller text** as the vertical gap.
    * Between similarly sized text blocks, use the **line height of the larger text**.

18. **Proximity & Grouping:**
    * Spacing must reflect content relationships. Section headings should always have **more top margin/padding than bottom margin/padding** (`margin-top > margin-bottom`) so they visually belong to the content below them.

19. **Button & Input Proportions:**
    * With a `~1.4x` line height, the text height should occupy roughly **50% of the total box height**, paired with wider horizontal padding than vertical padding.

20. **Marketing & Landing Page Scale:**
    * Experiment with oversized typography and generous whitespace on marketing pages to create clarity, focus, and visual impact.
    * Start from a size that fits a 360px phone, then grow: fluid type with `clamp()` (for example `clamp(2.5rem, 8vw, 6.5rem)`) or responsive prefixes (`tablet:`, `wide:`), reaching `80px`–`100px+` headings and `200px+` section gaps on wide screens only. These are a ceiling for a short headline on a sparse page, not a goal: size follows the amount of content, and a long headline or a dense page stays smaller. Never a fixed `text-[100px]` or `py-[200px]` without a smaller base.

## Part 3: Spatial & Geometry

21. **Concentric Border Radius:**
    * When nesting rounded containers (e.g., an image or button inside a card), calculate the outer radius using `Outer Radius = Inner Radius + Padding` so the curves remain visually parallel. Compute it from the token, as `calc(var(--r-md) + 12px)` for an inner `--r-md` and 12px of padding. A value derived from a token and the padding is allowed; a typed `20px` is not.

22. **Hairline Translucent Borders:**
    * Avoid opaque gray borders (`#ccc`). Use semi-transparent borders, defined once as the `--border-subtle` token (`rgba(0, 0, 0, 0.08)` in light mode; `rgba(255, 255, 255, 0.1)` in dark mode) so edges blend naturally against any background surface.

23. **Optical Alignment:**
    * Prioritize visual balance over strict mathematical centering. Asymmetric icons (such as a triangular "Play" icon inside a circle) should be nudged slightly (`translateX(1px)`) to appear optically centered.

## Part 4: Color & Elevation

24. **Tinted Neutrals:**
    * Avoid pure mathematical grays (`#808080`). Infuse neutral palettes with a subtle warm or cool tint (e.g., `slate`, `zinc`, or brand hue undertones) for a cleaner, more cohesive feel.

25. **Layered Shadows:**
    * Instead of a single blurry `box-shadow`, stack 2–3 shadow layers (a tight, sharper shadow near the base paired with a softer, wider ambient shadow) to mimic natural lighting.
    * Keep them faint, in light mode only, on floating layers (dropdowns, dialogs, toasts). Elevation comes first from surface contrast and a hairline border (rule 44 in [ux-principles](ux-principles.md)); in dark mode use rule 26 instead.

26. **Dark Mode Elevation & Desaturation:**
    * Shadows are barely visible on dark surfaces. Convey elevation in dark mode by subtly lightening higher surface layers, and slightly desaturate vibrant accent colors to prevent visual vibration and eye strain.

## Part 5: States, Resilience & Polish

27. **Tabular Numbers:**
    * Always apply `font-variant-numeric: tabular-nums` to dynamic numbers (timers, prices, counters, tables) so digits share equal width and prevent horizontal jitter as values update.

28. **Generous Hit Areas:**
    * Ensure small interactive icons (e.g., `16px` close buttons) have an accessible click/tap target of at least `44x44px` using invisible padding or pseudo-elements (`::after`).

29. **Optimistic UI & Content-Matched Skeletons:**
    * Reflect user actions (likes, toggles, saves) immediately in the UI before server confirmation. During initial loads, display skeleton placeholders that mirror the actual content layout rather than generic spinners.

30. **Zero Layout Shift (CLS Prevention):**
    * Always reserve explicit space (`aspect-ratio`, `width`, and `height`) for images, videos, embeds, and custom web fonts so content never jumps while loading.