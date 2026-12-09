import { CHECK_OUTPUT } from "@/content/facts";

// One class per line, written out so Tailwind finds them.
const STAGGER = ["[--i:0]", "[--i:1]", "[--i:2]", "[--i:3]", "[--i:4]"];

export function How() {
  return (
    <section id="how" className="border-t border-rule pb-10 pt-14">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-code">01</p>
      <h2 className="mb-4 mt-2 max-w-[18ch] font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-[1.15] tracking-[-0.02em]">
        Advice gets skipped. A gate does not.
      </h2>
      <p className="mb-4 max-w-[34em]">
        Rules written in plain text tell the agent what good work looks like. Under pressure, an agent skips
        advice. So the same rules also run as automatic checks after every edit, and once more before the agent
        is allowed to say it is done.
      </p>
      <p className="max-w-[34em]">
        Problems that already exist in your project are noted once. Only new ones block, and that count can only
        go down.
      </p>
      <p className="mt-6 text-sm text-ink-2">What the agent sees when it tries to silence a warning:</p>
      <pre className="mt-2 whitespace-pre-wrap border-y border-ink py-4 font-mono text-sm leading-[1.8] [overflow-wrap:anywhere]">
        {CHECK_OUTPUT.map((line, i) => (
          <span
            key={line}
            className={`reveal-line block ${STAGGER[i] ?? ""} ${i === 0 || i === CHECK_OUTPUT.length - 1 ? "text-code" : "text-bad"}`}
          >
            {line}
          </span>
        ))}
      </pre>
    </section>
  );
}
