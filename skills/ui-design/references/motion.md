# Motion Craft

Rules 63–76, continuing [visual-identity](visual-identity.md). Part 1 of [craft-guidelines](craft-guidelines.md) (rules 1–10) says how single interactions feel; this part covers reduced motion, performance, timing and state changes. Rules marked *guideline* cannot be checked exactly.

The reduced-motion tiers and the performance rules are written from [iart-ai/web-animation-skills](https://github.com/iart-ai/web-animation-skills) (MIT), rephrased and cut down to what a Next.js + Tailwind site needs.

## Part 15: Reduced Motion

63. **Tiered Reduced Motion:**
    * When `prefers-reduced-motion: reduce` is set, sort each animation into one of three tiers. Do not switch everything off with one `animation: none` / `transition: none` rule.
    * **Remove:** parallax, large slides or zooms, spins and 3D rotation, auto-playing carousels and marquees, smooth-scroll libraries, scroll-pinned scenes. These cause nausea and dizziness.
    * **Soften:** a small slide or pop-in becomes a plain opacity fade of 200ms or less, so elements do not teleport.
    * **Keep:** opacity fades, colour changes, focus-ring changes, loading indicators, and motion the meaning depends on.

64. **Neutralising Safety Net:**
    * If a project adds a global reduced-motion rule, set durations to `0.01ms`, not `0s`, and `animation-iteration-count: 1`. A `0s` duration can stop `transitionend` and `animationend` from firing, and an infinite loop keeps running without the count.
    * A blanket rule removes tier 3 too. Prefer the per-tier rules of rule 63; use a blanket rule only as a backstop and keep it from winning over them (no `!important` on a rule meant to be overridden).

65. **Opt In For Elaborate Motion:**
    * Write the resting style as the final, visible state. Add large entrance effects only inside `@media (prefers-reduced-motion: no-preference)`. Content then shows when the query is off, unsupported, or the animation never runs.

66. **JS-Driven Motion:**
    * CSS cannot gate canvas, WebGL or an animation library. Read `matchMedia("(prefers-reduced-motion: reduce)")` and listen for its `change` event, since people switch the setting without reloading.
    * Render the first pass static, so server and client markup match and nobody who asked for less motion sees a frame of it. Start the motion in an effect once `reduce` is known to be false.

67. **Pause For Long Motion** *(guideline)*:
    * Anything that moves by itself for more than 5 seconds (carousel, marquee, looping video) has a visible pause control. This holds even when reduced motion is off (WCAG 2.2.2).

## Part 16: Performance

68. **Shadows By Opacity:**
    * Do not animate `box-shadow` itself; each frame repaints a blurred area. Put the shadow on a pseudo-element and animate its `opacity`. This also fits rule 44 (shadows on floating layers only).

69. **Layout Change By Transform:**
    * Move or resize with `transform`. When the real layout changes (reorder, expand, move to another container), use FLIP: measure before, change the layout, measure after, start from the inverse transform and animate to none. `scale` stretches text, so use FLIP when content must stay crisp.
    * For `height: auto`, rule 5 (`interpolate-size`) covers an accordion; where that is not available, animate a grid row from `0fr` to `1fr`; the content needs `overflow: hidden` and `min-height: 0`.

70. **Reads Before Writes:**
    * In script, read layout values (`getBoundingClientRect`, `offsetWidth`) for all elements first, then write styles. A read after a write forces layout, and in a loop it forces layout again on every pass.

71. **Just-In-Time `will-change`:**
    * Set `will-change: transform` shortly before an animation and remove it when it ends. Leaving it on many elements keeps a GPU layer for each and slows the page.

72. **Check The Frame** *(guideline)*:
    * Record the animation in the browser's Performance panel: no Layout or Paint work per frame, only compositing. Then look at it once with reduced motion on (rule 63), and once with the page in both themes.

## Part 17: Timing & State

73. **Duration Bands:**
    * A response to a click or tap runs 100–250ms; past about 400ms it feels slow (rule 40). Larger movements may take longer, but a page-entrance reveal still stays near 600ms or less. Name each duration as a token (`--motion-press`, `--motion-ui`, `--motion-enter`, `--motion-exit`, `--motion-reveal`); a component does not type a literal.
    * Do not hold readable content back behind a scroll reveal or a long stagger. Tie a reveal to scroll position, not to a delay after arrival; keep stagger steps to 30–50ms and cap the whole sequence under about 300ms, so nobody waits for text.

74. **Enter Slower Than Exit:**
    * Things arrive with `ease-out` and leave with `ease-in`, and leaving is shorter (about two thirds of the entrance). Arrival can be seen; leaving should get out of the way.

75. **CSS Enter And Exit:**
    * Use `@starting-style` for the first frame of an element that appears, and `transition-behavior: allow-discrete` so `display` and the dialog or popover `overlay` can transition, so an exit plays before the element is removed. Without browser support the element simply appears and disappears, which is the fallback.

76. **One Continuous State Change:**
    * Loading, success and error are one motion on the same element, not a swap: a button keeps its place and size while its label or icon fades from one state to the next. A label change of the same control (Copy to Copied) fades, it does not jump.
