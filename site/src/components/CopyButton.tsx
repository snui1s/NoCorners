"use client";

import { useEffect, useRef, useState } from "react";

type Props = { text: string; label: string; variant: "primary" | "inline" };
type State = "idle" | "copied" | "manual";

const STYLES: Record<Props["variant"], string> = {
  primary:
    "inline-flex min-h-12 items-center rounded-control bg-accent px-5 font-semibold text-accent-ink",
  inline:
    "min-h-11 min-w-[4.5rem] shrink-0 rounded-[calc(var(--radius-control)-3px)] bg-ink px-3.5 text-sm font-semibold text-paper",
};

export function CopyButton({ text, label, variant }: Props) {
  const [state, setState] = useState<State>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    let next: State = "manual";
    try {
      await navigator.clipboard.writeText(text);
      next = "copied";
    } catch {
      next = "manual";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), next === "copied" ? 1400 : 3000);
  }

  const shown = state === "copied" ? "Copied" : state === "manual" ? "Select and copy" : label;

  return (
    <button
      type="button"
      data-variant={variant}
      onClick={copy}
      aria-live="polite"
      className={`${STYLES[variant]} cursor-pointer transition-transform duration-(--duration-ui) ease-out active:scale-[0.97]`}
    >
      {shown}
    </button>
  );
}
