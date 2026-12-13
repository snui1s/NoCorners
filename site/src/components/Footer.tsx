import { INSTALL, VERSION } from "@/content/facts";

const link =
  "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap underline underline-offset-4 transition-colors duration-(--motion-ui) ease-out hov:text-brand";

export function Footer() {
  return (
    <footer className="mt-12 flex flex-col gap-1 wide:gap-8 border-t border-rule py-3 text-sm text-ink-2 wide:flex-row wide:items-center wide:justify-between">
      <span className="inline-flex min-h-11 items-center">
        v{VERSION} / Free to use (MIT). Made so I would not have to watch my AI agent work.
      </span>
      <div className="flex flex-wrap gap-x-6">
        <a href="/changelog" className={link}>
          Release notes
        </a>
        <a href={INSTALL.repo} className={link}>
          github.com/snui1s/NoCorners
        </a>
      </div>
    </footer>
  );
}
