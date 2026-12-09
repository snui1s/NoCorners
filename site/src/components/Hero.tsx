export function Hero() {
  return (
    <section className="pb-16 pt-14 wide:pt-22">
      <p className="enter [--i:0] font-mono text-label uppercase tracking-[0.08em] text-code">
        Rules and checks for AI coding agents / Next.js + FastAPI + UI Design
      </p>
      <h1 className="enter [--i:1] mt-4 max-w-[18ch] font-display text-[clamp(2.6rem,7.5vw,5rem)] leading-[1.1] tracking-[-0.03em] wide:leading-[1.05]">
        Your AI agent must fix the problem, not hide it.
      </h1>
      <p className="enter [--i:4] mt-8 max-w-[34em] text-xl text-ink-2">
        When a test or a code check fails, an AI coding agent often takes the
        quick way out: it switches the warning off, or leaves a note that
        excuses the mess. NoCorners blocks those shortcuts, so the only way
        through is to fix the real problem. You do not have to watch it work.
      </p>
    </section>
  );
}
