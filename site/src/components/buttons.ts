// The one shared set of button styles (ui-design tokens.md): 44px tall, one pressed state, one
// radius. A new variant goes here, not in a component.
export const button = {
  base: "inline-flex min-h-11 cursor-pointer select-none items-center justify-center rounded-control font-semibold transition-[scale,background-color] duration-(--motion-press) ease-out active:scale-[0.97]",
  primary: "bg-accent px-5 text-accent-ink hov:bg-accent-hover",
  secondary: "shrink-0 bg-hair px-4 text-ink hov:bg-rule",
  icon: "size-11 text-ink hov:bg-hair",
} as const;
