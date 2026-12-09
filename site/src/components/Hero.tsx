import { INSTALL, VERSION } from "@/content/facts";
import { CopyButton } from "./CopyButton";

export function Hero() {
  return (
    <section className="pb-16 pt-14 md:pt-22">
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-ink-2">
        Skills and checks for Claude Code · Next.js + FastAPI
      </p>
      <h1 className="mt-4 font-display text-[clamp(3.4rem,11vw,8rem)] leading-[0.9] tracking-[-0.045em]">
        No corners cut.
      </h1>
      <p className="mb-7 mt-8 max-w-[34em] text-[22px] leading-normal text-ink-2">
        A <code className="font-mono text-[0.82em]">type: ignore</code> with no rule code, or a bare{" "}
        <code className="font-mono text-[0.82em]">noqa</code>, fails the check, and Claude fixes the code. The
        skills also tell it not to write a comment that excuses a hack.
      </p>
      <div className="flex flex-wrap items-center gap-x-3">
        <CopyButton text={INSTALL.marketplace} label="Copy step 1 of 2" variant="primary" />
        <a href={INSTALL.zip} className="inline-flex min-h-11 items-center text-base underline underline-offset-4">
          Download ZIP
        </a>
      </div>
      <p className="mt-3 font-mono text-[13px] text-ink-2 [overflow-wrap:anywhere]">
        1 {INSTALL.marketplace}
        <br />2 {INSTALL.plugin}
      </p>
      <p className="mt-3 text-[15px] text-ink-2">v{VERSION} · MIT · lives in your repo</p>
    </section>
  );
}
