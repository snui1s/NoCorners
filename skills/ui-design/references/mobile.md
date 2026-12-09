# Mobile Web

Rules 85–92. A site that works with a mouse can still feel wrong on a phone: stuck hover, a grey flash on tap, a layout the wrong height, a page that zooms into a field. These rules are the small fixes that make a website feel like an app. Follow the platform's own signals (media queries, `env()`, `dvh`), never the user-agent string or the screen width, and never assume touch and mouse exclude each other (a tablet with a trackpad, a laptop with a touch screen).

Written from the mobile-native skill in [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT, Copyright (c) 2026 Emil Kowalski), rephrased. Rules marked *guideline* cannot be checked exactly.

## Part 19: Mobile Web

85. **Hover Only Where Hover Exists:**
    * Put every `:hover` rule, hover animation included, inside `@media (hover: hover) and (pointer: fine)`. On a touch screen a tap leaves the hover state stuck until the next tap elsewhere. (Tailwind's `hover:` variant already does this; plain CSS does not.)

86. **Viewport Units:**
    * Do not use `100vh` for an app shell or anything pinned to the bottom: it ignores the browser bar. Use `100dvh` for the shell. Use `100svh` for a marketing hero, so it does not jump when the bar hides on scroll.

87. **Inputs Never Zoom The Page:**
    * Text inputs, textareas and selects are `16px` or larger on touch screens. A smaller size makes iOS zoom in on focus. Fix the size; never add `user-scalable=no` or `maximum-scale=1` to the viewport, which blocks zoom for everyone who needs it.

88. **Instant Tap Feedback:**
    * Show the pressed state on `:active` or `pointerdown`, not on `click`, and add `touch-action: manipulation` to buttons and links so a tap is not delayed. Remove the grey tap flash with `-webkit-tap-highlight-color: transparent` only because the control has its own pressed state (rule 2).

89. **Safe Areas:**
    * Add `viewport-fit=cover` to the viewport meta tag, then pad fixed edges (a bottom bar, a full-bleed header) with `env(safe-area-inset-*)`. Without `viewport-fit=cover` every inset is `0`.

90. **Scroll Ownership:**
    * Stop pull-to-refresh and overscroll bounce from hijacking the page with `overscroll-behavior`, not with `touchmove` and `preventDefault()`. A horizontal carousel or swipe surface sets `touch-action: pan-y` so vertical scrolling still works; `touch-action: none` is only for a surface the user never needs to scroll past.

91. **Selection On Controls Only:**
    * `user-select: none` belongs on buttons and other controls, where a long press would select the label. Never put it on `body` or on text people may want to copy.

92. **Theme Colour And Real Hardware** *(guideline)*:
    * Give `theme-color` once per scheme (`media="(prefers-color-scheme: light)"` and `dark`) so the browser bar matches the page.
    * Emulation cannot show sticky hover, tap delay, rubber-banding, safe areas or the on-screen keyboard. Before calling a mobile fix done, open the dev server by its IP on a real phone.
