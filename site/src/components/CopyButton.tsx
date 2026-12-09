"use client";

import { useEffect, useRef, useState } from "react";

type Props = { text: string; label: string };
type State = "idle" | "copied" | "manual";

const STYLE =
  "min-h-11 min-w-[4.5rem] shrink-0 rounded-[calc(var(--radius-control)-3px)] bg-ink px-3.5 text-sm font-semibold text-paper";

export function CopyButton({ text, label }: Props) {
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
      onClick={copy}
      aria-live="polite"
      className={`${STYLE} cursor-pointer transition-[scale] duration-(--motion-press) ease-out active:scale-[0.97]`}
    >
      <span key={shown} className="animate-fade">
        {shown}
      </span>
    </button>
  );
}
