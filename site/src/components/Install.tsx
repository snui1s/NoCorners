import { INSTALL } from "@/content/facts";
import { CopyButton } from "./CopyButton";

function Command({ text }: { text: string }) {
  return (
    <div className="mt-2 flex max-w-[620px] items-center justify-between gap-3 rounded-control border border-ink py-[3px] pl-3.5 pr-[3px] font-mono text-[13px] text-code">
      <code className="min-w-0 overflow-x-auto whitespace-nowrap">{text}</code>
      <CopyButton text={text} label="Copy" />
    </div>
  );
}

export function Install() {
  return (
    <section id="install" className="border-t border-ink pb-10 pt-22">
      <h2 className="mb-6 max-w-[10ch] font-display text-[clamp(3rem,9vw,6.5rem)] leading-[0.92] tracking-[-0.04em]">
        Install it.
      </h2>
      <Command text={INSTALL.marketplace} />
      <Command text={INSTALL.plugin} />
      <a
        href={INSTALL.zip}
        data-variant="primary"
        className="mt-5 inline-flex min-h-12 items-center rounded-control bg-accent px-5 font-semibold text-accent-ink transition-[scale] duration-(--motion-press) ease-out active:scale-[0.97]"
      >
        Download ZIP
      </a>
    </section>
  );
}
