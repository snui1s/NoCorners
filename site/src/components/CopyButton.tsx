"use client";

import { useEffect, useRef, useState } from "react";
import { button } from "./buttons";

type Props = { text: string; label: string };
type State = "idle" | "copied" | "manual";

const MANUAL = "Select and copy";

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

  const shown = state === "copied" ? "Copied" : state === "manual" ? MANUAL : label;
  // The name says what is copied; the visible word stays short and is part of it.
  const name = state === "copied" ? "Copied" : `${shown} ${text}`;

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-live="polite"
        aria-label={name}
        className={`${button.base} ${button.secondary} inline-grid`}
      >
        {/* The longest label sets the width, so the button never changes size (craft rule 30). */}
        <span aria-hidden="true" className="invisible col-start-1 row-start-1">
          {MANUAL}
        </span>
        <span key={shown} className="col-start-1 row-start-1 animate-fade">
          {shown}
        </span>
      </button>
      {state === "manual" ? (
        <span role="alert" className="sr-only">
          The browser blocked copying. Select the command and copy it.
        </span>
      ) : null}
    </>
  );
}
