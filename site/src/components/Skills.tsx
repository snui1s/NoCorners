import { SKILLS } from "@/content/facts";

export function Skills() {
  return (
    <section id="skills" className="border-t border-rule pb-10 pt-14">
      <p className="font-mono text-xs text-accent">02</p>
      <h2 className="mb-4 mt-2 font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-none tracking-[-0.03em]">
        Six skills.
      </h2>
      <ol aria-label="Skills" className="mt-5 list-none p-0">
        {SKILLS.map((s, i) => (
          <li
            key={s.name}
            className="grid grid-cols-[36px_1fr] items-baseline gap-x-3 border-t border-hair py-3.5 md:grid-cols-[44px_210px_1fr]"
          >
            <span className="font-mono text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
            <b className="font-display text-xl tracking-[-0.02em]">{s.name}</b>
            <span className="col-start-2 text-[17px] leading-normal text-ink-2 md:col-start-auto">{s.summary}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
