import { INSTALL, SKILLS } from "@/content/facts";

export function Skills() {
  return (
    <section id="skills" className="border-t border-rule pb-10 pt-14">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-code">02</p>
      <h2 className="mb-4 mt-2 font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-[1.15] tracking-[-0.02em]">
        Six rule sets.
      </h2>
      <ol aria-label="Skills" className="mt-5 list-none p-0">
        {SKILLS.map((s, i) => (
          <li
            key={s.name}
            className="grid grid-cols-[36px_1fr] items-center gap-x-3 border-t border-hair py-4 wide:items-baseline wide:grid-cols-[44px_210px_1fr]"
          >
            <span className="font-mono text-label tracking-[0.08em] text-code">{String(i + 1).padStart(2, "0")}</span>
            {/* Only the name is the link, so the description stays easy to select and copy. The ::after gives it a
                44px tap area without adding height, so every row keeps equal space above and below (rule 28). It takes no
                hover transition: the pointer sweeps down the list and each one would trail (rule 93). */}
            <h3 className="font-display text-xl tracking-[-0.02em]">
              <a
                href={`${INSTALL.repo}/tree/main/skills/${s.name}`}
                className="relative inline-block cursor-pointer no-underline hov:text-brand after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']"
              >
                {s.name}
              </a>
            </h3>
            <p className="col-start-2 mt-1 self-start text-base text-ink-2 wide:col-start-auto wide:mt-0">{s.summary}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
