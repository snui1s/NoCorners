export function Hero() {
  return (
    <section className="pb-16 pt-14 md:pt-22">
      <p className="enter [--i:0] font-mono text-xs uppercase tracking-[0.08em] text-code">
        Skills and checks for Claude Code / Next.js + FastAPI
      </p>
      <h1 className="enter [--i:1] mt-4 font-display text-[clamp(3.4rem,11vw,8rem)] leading-[0.9] tracking-[-0.045em]">
        No corners cut.
      </h1>
      <p className="enter [--i:2] mt-8 max-w-[34em] text-[22px] leading-normal text-ink-2">
        Left alone, a coding agent makes a failing check pass the fast way: a{" "}
        <code className="font-mono text-[0.82em] text-code">type: ignore</code>, an{" "}
        <code className="font-mono text-[0.82em] text-code">as any</code>, a comment that excuses a hack. NoCorners makes
        fixing the code the only way that passes, so you do not have to watch it work.
      </p>
    </section>
  );
}
