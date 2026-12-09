import { CHECK_OUTPUT } from "@/content/facts";

// One class per line, written out so Tailwind finds them.
const STAGGER = ["[--i:0]", "[--i:1]", "[--i:2]", "[--i:3]", "[--i:4]"];

export function How() {
  return (
    <section id="how" className="border-t border-rule pb-10 pt-14">
      <p className="font-mono text-xs text-code">01</p>
      <h2 className="mb-4 mt-2 max-w-[18ch] font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-none tracking-[-0.03em]">
        A skill is advice. A hook is a gate.
      </h2>
      <p className="mb-4 max-w-[34em]">
        Skills describe what good code looks like in this stack, and they get skipped under pressure. So the
        same rules run again as hooks after every edit, and once more before Claude may say it is done.
      </p>
      <p className="max-w-[34em]">
        Old violations in your repo are recorded once. Only a new one blocks, and the count can only go down.
      </p>
      <pre className="mt-6 whitespace-pre-wrap border-y border-ink py-3.5 font-mono text-sm leading-[1.8] [overflow-wrap:anywhere]">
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
