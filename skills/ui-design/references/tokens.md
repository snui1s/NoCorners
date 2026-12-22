# Design tokens

Tokens live in one place and are exposed to Tailwind, so utilities follow the theme and dark mode automatically.

## Example from a real project

These are one project's values. A new project defines its own palette and does not copy them.

```css
:root {
  --bg: #faf8f5;  --surface: #ffffff;  --ink: #17181c;  --muted: #646a73;
  --brand: #f26a21;  --ok: #0f7a47;  --warn: #8f5b00;  --bad: #b3261e;
  --r-sm: 6px;  --r-md: 8px;  --r-lg: 12px;  --r-xl: 16px;
  --motion-press: 150ms;  --motion-ui: 160ms;  --motion-enter: 180ms;  --motion-exit: 120ms;  --motion-reveal: 500ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
}
@theme inline { --color-brand: var(--brand); --color-ink: var(--ink); /* ...one per token */ }
```

Components then use `bg-brand`, `text-ink`, `rounded-md`.

## Rules

- Every colour, radius, shadow and duration is a token. A component with `bg-[#fff]`, `rounded-[7px]` or `style={{ color: "#fff" }}` is a bug (the `no-hardcoded-colour-in-classname` rule reports it).
- Define light and dark values for each colour token; dark mode follows the system and can be overridden with a `data-theme` attribute.
- Neutral greys carry a slight tint; no pure `#808080`. Text and the page background are not pure `#000` or `#FFF` either; a card surface may be white against a tinted page (rule 51).
- Status colours (ok, warn, bad) meet contrast on both surfaces and always come with an icon or text.
- Spacing follows a 4px grid.
- A nested container's radius is the inner radius token plus the padding, as `calc(var(--r-md) + 12px)` (craft rule 21), so it matches no single token and needs none.
- Easing and durations are tokens too, for example `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (and `--ease-in-out` for on-screen movement, rule 74), and durations such as `--motion-press: 150ms`, `--motion-ui: 160ms`, `--motion-enter: 180ms` for a component arriving, a shorter `--motion-exit: 120ms`, and `--motion-reveal: 500ms` for a page or section reveal (rules 73, 74). UI movement uses them, not the browser default `ease` or `linear`, and not a literal `150ms` in a component.
- The values in the craft guidelines are token values. Define a hairline border as `--border-subtle` (`rgba(0, 0, 0, 0.08)` light, `rgba(255, 255, 255, 0.1)` dark), and name the durations of the shake and slide rules. A component never types `rgba(...)` or a duration itself.
- Need a new colour? Add the token for both themes, check contrast, then use it. Do not tint a component locally.
- A scrim or overlay uses a token or `color-mix` of tokens.
- Buttons come from one shared style module (regular 44px tall; small and icon buttons may look smaller but keep a 44x44px hit area). A new variant goes in that module.
- Tailwind: utilities in the component; no stylesheet rules outside a cascade layer, since they beat utilities.

## Checklist

Check only what this change touched. Mark each line pass, fixed, or not applicable; a line you could not check (it needs a browser or a real phone) is "not checked", never a pass. Report as [SKILL.md](../SKILL.md) says.

- [ ] No literal colour, radius, shadow, duration or easing in a component.
- [ ] Every colour token has a light and a dark value, and contrast was checked in both.
- [ ] Greys are tinted; text and page are not pure black or white.
- [ ] Status colours come with an icon or text.
- [ ] Spacing is on the 4px grid.
- [ ] A nested radius is computed from the inner token plus the padding.
- [ ] Scrims and overlays come from a token or `color-mix` of tokens.
- [ ] Buttons come from the shared style module.
- [ ] No stylesheet rule sits outside a cascade layer.
