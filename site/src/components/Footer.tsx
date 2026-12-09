import { INSTALL, VERSION } from "@/content/facts";

export function Footer() {
  return (
    <footer className="mt-12 flex flex-col justify-between gap-2 border-t border-rule py-4 text-sm text-ink-2 md:flex-row">
      <span>v{VERSION} · MIT. Made so I would not have to watch Claude work.</span>
      <a href={INSTALL.repo} className="inline-flex min-h-11 items-center underline underline-offset-4">
        github.com/snui1s/NoCorners
      </a>
    </footer>
  );
}
