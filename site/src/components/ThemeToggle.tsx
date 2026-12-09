"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

function currentTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function saveTheme(theme: Theme): boolean {
  try {
    localStorage.setItem("theme", theme);
    return true;
  } catch {
    return false;
  }
}

const ICON =
  "theme-icon absolute inset-0 m-auto size-5 transition-[opacity,rotate,scale] duration-(--motion-icon) ease-out";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  const [remembered, setRemembered] = useState(true);

  useEffect(() => {
    setTheme(currentTheme());
  }, []);

  function toggle() {
    const next: Theme = currentTheme() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.dataset.theme = next;
    setTheme(next);
    setRemembered(saveTheme(next));
    setTimeout(() => root.classList.remove("theme-switching"), 50);
  }

  const label = theme === null ? "Switch colour theme" : `Switch to ${theme === "dark" ? "light" : "dark"} theme`;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={remembered ? label : "Your browser blocks storage, so this choice is not remembered"}
      className="relative inline-flex size-11 cursor-pointer items-center justify-center rounded-control text-ink transition-[scale] duration-(--motion-press) ease-out active:scale-[0.97]"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className={`${ICON} opacity-100 dark:rotate-90 dark:scale-[0.6] dark:opacity-0 motion-reduce:dark:rotate-0 motion-reduce:dark:scale-100`}
      >
        <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className={`${ICON} -rotate-90 scale-[0.6] opacity-0 motion-reduce:-rotate-0 motion-reduce:scale-100 dark:rotate-0 dark:scale-100 dark:opacity-100`}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
      </svg>
    </button>
  );
}
