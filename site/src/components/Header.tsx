import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "#how", label: "How" },
  { href: "#skills", label: "Skills" },
  { href: "#results", label: "Results" },
  { href: "#install", label: "Install" },
];

// `prefix` is "/" on a page that is not the home page (the 404 page), so the links go home first.
export function Header({ prefix = "" }: { prefix?: string }) {
  return (
    <header id="top" className="border-b border-ink bg-paper tablet:sticky tablet:top-0 tablet:z-1 tablet:h-(--header-height)">
      <div className="mx-auto flex min-h-14 tablet:min-h-0 tablet:h-full max-w-[880px] flex-wrap items-center justify-between gap-x-4 px-5 tablet:px-8">
        <a
          href={`${prefix}#top`}
          className="inline-flex min-h-11 items-center font-display text-xl tracking-[-0.02em] no-underline transition-colors duration-(--motion-ui) ease-out hov:text-brand"
        >
          NoCorners
        </a>
        <div className="-mr-3 flex flex-wrap items-center">
          <nav aria-label="Page" className="-ml-3 flex flex-wrap">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={`${prefix}${l.href}`}
                className="inline-flex min-h-11 items-center px-3 text-sm text-ink-2 no-underline transition-colors duration-(--motion-ui) ease-out hov:text-ink hov:underline hov:underline-offset-4"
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
