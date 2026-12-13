import { INSTALL } from "@/content/facts";
import { button } from "./buttons";
import { CopyButton } from "./CopyButton";

function Command({ text }: { text: string }) {
  return (
    <div className="mt-2 flex max-w-[620px] items-center justify-between gap-3 rounded-[calc(var(--radius-control)+4px)] border border-ink p-1 pl-4 font-mono text-xs text-code">
      <code className="min-w-0 py-2 [overflow-wrap:anywhere]">{text}</code>
      <CopyButton text={text} label="Copy" />
    </div>
  );
}

export function Install() {
  return (
    <section id="install" className="border-t border-ink pb-10 pt-22">
      <h2 className="mb-6 max-w-[10ch] font-display text-[clamp(3rem,9vw,6.5rem)] leading-[1.05] tracking-[-0.03em]">
        Install it.
      </h2>
      <p className="mt-2 max-w-[34em] text-sm text-ink-2">
        Claude Code: the rules and the automatic checks.
      </p>
      <Command text={INSTALL.marketplace} />
      <Command text={INSTALL.plugin} />
      <p className="mt-6 max-w-[34em] text-sm text-ink-2">
        To start a new project in an empty folder, with the rules and checks in place from the first line. Use any of
        nextjs, react and fastapi.
      </p>
      <Command text={INSTALL.newProject} />
      <p className="mt-6 max-w-[34em] text-sm text-ink-2">
        Other AI agents: the rules only, without the automatic checks. Needs Node 22.20 or newer.
      </p>
      <Command text={INSTALL.skills} />
      <a
        href={INSTALL.zip}
        data-variant="primary"
        className={`${button.base} ${button.primary} mt-8`}
      >
        Download ZIP
      </a>
    </section>
  );
}
