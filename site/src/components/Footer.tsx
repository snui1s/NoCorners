import { INSTALL, VERSION } from "@/content/facts";

export function Footer() {
  return (
    <footer className="mt-12 flex flex-col gap-1 border-t border-rule py-3 text-sm text-ink-2 md:flex-row md:items-center md:justify-between">
      <span className="inline-flex min-h-11 items-center">v{VERSION} · MIT. Made so I would not have to watch Claude work.</span>
      <a href={INSTALL.repo} className="inline-flex min-h-11 items-center underline underline-offset-4">
        github.com/snui1s/NoCorners
      </a>
    </footer>
  );
}
