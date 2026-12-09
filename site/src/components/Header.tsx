import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "#how", label: "How" },
  { href: "#skills", label: "Skills" },
  { href: "#results", label: "Results" },
  { href: "#install", label: "Install" },
];

export function Header() {
  return (
    <header className="border-b border-ink">
      <div className="mx-auto flex min-h-14 max-w-[880px] flex-wrap items-center justify-between gap-x-4 px-5 md:px-8">
        <b className="font-display text-xl tracking-[-0.02em]">NoCorners</b>
        <div className="-mr-2.5 flex flex-wrap items-center">
          <nav aria-label="Page" className="-ml-2.5 flex flex-wrap">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="inline-flex min-h-11 items-center px-2.5 text-[15px] text-ink-2 no-underline"
              >
                {l.label}
              </a>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
