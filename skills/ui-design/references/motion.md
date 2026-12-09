# Motion Craft

Rules 63–84, continuing [visual-identity](visual-identity.md). Part 1 of [craft-guidelines](craft-guidelines.md) (rules 1–10) says how single interactions feel; this part covers reduced motion, performance, timing, state changes and the judgement of whether to animate at all. Rules marked *guideline* cannot be checked exactly.

Sources, both MIT and rephrased here: the reduced-motion tiers and the performance rules (63–76) follow [iart-ai/web-animation-skills](https://github.com/iart-ai/web-animation-skills); the judgement rules (77–84) follow [emilkowalski/skills](https://github.com/emilkowalski/skills) (Copyright (c) 2026 Emil Kowalski). Where the two disagree, the stricter rule for UI is used (rule 74).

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

71. **Measured `will-change`:**
    * Browsers already promote an element that animates `transform` or `opacity`, so `will-change` does nothing on the common path. Add it to the animating element, never to `*` or a large container, when you see a one-pixel shift at the start or end of the animation or measure dropped frames, and keep the layer small. Every promoted layer costs GPU memory, so remove `will-change` once the problem it fixed is gone or the animation stops.

72. **Check The Frame** *(guideline)*:
    * Record the animation in the browser's Performance panel: no Layout or Paint work per frame, only compositing. Then look at it once with reduced motion on (rule 63), and once with the page in both themes.

## Part 17: Timing & State

73. **Duration Bands:**
    * A response to a click or tap runs 100–250ms; past about 400ms it feels slow (rule 40). Larger movements may take longer, but a page-entrance reveal still stays near 600ms or less. Name each duration as a token (`--motion-press`, `--motion-ui`, `--motion-enter`, `--motion-exit`, `--motion-reveal`); a component does not type a literal.
    * Do not hold readable content back behind a scroll reveal or a long stagger. Tie a reveal to scroll position, not to a delay after arrival; keep stagger steps to 30–50ms and cap the whole sequence under about 300ms, so nobody waits for text.

74. **Enter Slower Than Exit:**
    * Things arrive and leave with `ease-out`. An element that is already on screen and moves from one place to another (a sliding tab indicator, a toggle thumb) may use `ease-in-out` (`--ease-in-out`). Never use `ease-in` for a UI animation: it starts slowly, in the moment the user is watching most closely, so it feels slower than the same duration with `ease-out`.
    * Leaving is shorter than arriving (about two thirds). Arrival can be seen; leaving should get out of the way. Slow where the user is deciding (a hold-to-confirm press), fast where the system responds (the release).

75. **CSS Enter And Exit:**
    * Use `@starting-style` for the first frame of an element that appears, and `transition-behavior: allow-discrete` so `display` and the dialog or popover `overlay` can transition, so an exit plays before the element is removed. Without browser support the element simply appears and disappears, which is the fallback.
    * `@starting-style` also gives an enter animation to an element a React component renders conditionally (`{open && <Toast />}`). An exit does not play there, because React removes the element at once: keep it mounted and change a state or `data-` attribute, or use a native `<dialog>` or popover.

76. **One Continuous State Change:**
    * Loading, success and error are one motion on the same element, not a swap: a button keeps its place and size while its label or icon fades from one state to the next. A label change of the same control (Copy to Copied) fades, it does not jump.

## Part 18: Motion Judgement

77. **Frequency Gate:**
    * Ask how often the user sees it. An action repeated hundreds of times a day gets no animation, and no action started from the keyboard (shortcut, command palette, arrow-key navigation) animates. A focus ring is not such an action: it keeps its short transition (rule 63). Things seen tens of times a day (hover, list rows, frequent toggles) shrink to a barely noticeable version. Occasional things (modal, drawer, toast) get a normal animation; rare ones (onboarding, a first success) may delight.
    * On a marketing page, one hero entrance can stay. A scroll reveal on every section does not: the visitor sees it once per section on every visit, and it holds content back from people who scroll fast.

78. **Purpose Test:**
    * Name why it moves: feedback (a button heard the press), spatial consistency (it leaves the way it came), state indication, explanation, or softening a change that would jar. "It looks nice" is a purpose only for something seen rarely.

79. **Name The Properties:**
    * No `transition: all`. List the properties (`transition-property: transform, opacity`). `all` animates whatever changes next, layout properties nobody meant to animate included.

80. **Transitions For Interruptible UI:**
    * Use a CSS transition, not `@keyframes`, for anything that can be triggered quickly (toasts, toggles, menus). A transition retargets from where the element is now; keyframes restart from the first frame. Keyframes stay for what cannot be reversed: a spinner, a marquee, a one-time entrance.
    * Never make the user wait for an animation: no disabled trigger, no `isAnimating` guard, no queued click. Change the state on the click, not when the animation ends.
    * While something fades out, give it `pointer-events: none` so it does not catch clicks. Cancel old timeouts and `animationend` handlers on each change.

81. **Origin-Aware Popovers:**
    * A popover, tooltip or dropdown scales from its trigger (`transform-origin` from the anchor), not from the centre. A modal has no trigger to point at and keeps the centre. It starts from the scale of rule 1, not from `0`.

82. **One Entrance Per Container:**
    * If a panel slides in, its content is already there. Do not animate a parent in and also stagger its children: that is two entrances to wait through.
    * Never stagger UI the user opens many times a day (menu rows, dropdown items, command palette); the items appear together or not at all. Where a stagger is right, vary delay or distance by importance (a uniform stagger moves like a metronome) and keep rule 73's limits.
    * Nothing may block interaction: whatever is visible is clickable.

83. **Exits Together, Short, Matching:**
    * Items leave all at once, not in reverse stagger; the user has already decided. An exit mirrors its entrance (it slid in from the right, it leaves to the right). Direction follows meaning: Next moves content left, Back moves it right (rule 4 for steppers).

84. **Cheap Frames:**
    * Do not drive a per-frame value through a CSS variable set on a parent: every child recalculates its style on every frame. Write `transform` on the moving element.
    * To hide an imperfect crossfade between two states, add `filter: blur(2px)` to `blur(5px)` for the length of the change, on a small element only (an icon or a label that swaps), never on a large container. Keep any animated blur under 20px; blur repaints, so it is slow, Safari most of all, and it counts against rule 72.
