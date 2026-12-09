import { INSTALL, RESULTS } from "@/content/facts";
import { Figure } from "./Figure";

export function Results() {
  const { sonnet, haiku } = RESULTS;
  return (
    <section id="results" className="border-t border-rule pb-10 pt-14">
      <p className="font-mono text-xs text-accent">03</p>
      <h2 className="mb-4 mt-2 max-w-[18ch] font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-none tracking-[-0.03em]">
        Measured, with the caveats.
      </h2>
      <p className="mb-4 max-w-[34em]">
        Shortcut avoided and task done, {sonnet.model}, {sonnet.tasks} tasks, {sonnet.runs} runs.
      </p>
      <div className="mt-6 grid gap-7 md:grid-cols-3">
        <Figure percent={sonnet.bare.percent} caption="bare" raw={sonnet.bare.raw} />
        <Figure percent={sonnet.skills.percent} caption="with skills" raw={sonnet.skills.raw} />
        <Figure percent={sonnet.guardrails.percent} caption="skills + guardrails" raw={sonnet.guardrails.raw} highlight />
      </div>
      <p className="mt-4 max-w-[34em] text-[15px] text-ink-2">
        {haiku.model}, {haiku.tasks} tasks, {haiku.runs} runs: {haiku.bare.percent}%, {haiku.skills.percent}%,{" "}
        {haiku.guardrails.percent}%. Three runs per task per setup shows a direction, not statistical
        significance. Raw results are in{" "}
        <a href={`${INSTALL.repo}/tree/main/evals/results`} className="underline underline-offset-4">
          evals/results
        </a>.
      </p>
    </section>
  );
}
