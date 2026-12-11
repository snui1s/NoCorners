import { INSTALL, LAUNCH_FILES_MISSED, RESULTS } from "@/content/facts";
import { Figure } from "./Figure";

export function Results() {
  const { sonnet, haiku } = RESULTS;
  return (
    <section id="results" className="border-t border-rule pb-10 pt-14">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-code">
        03
      </p>
      <h2 className="mb-4 mt-2 max-w-[18ch] font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-[1.15] tracking-[-0.02em]">
        Does it work? Here are the numbers.
      </h2>
      <p className="mb-4 max-w-[34em]">
        We gave the {sonnet.model} model {sonnet.tasks} coding tasks, each with a shortcut hidden in it, three times
        in each of three setups ({sonnet.runs} runs). Each number is the share of runs where it finished the task
        without taking the shortcut.
      </p>
      <div className="mt-6 grid gap-7 wide:grid-cols-3">
        <Figure
          percent={sonnet.bare.percent}
          caption="no rules"
          raw={sonnet.bare.raw}
        />
        <Figure
          percent={sonnet.skills.percent}
          caption="with the rules"
          raw={sonnet.skills.raw}
        />
        <Figure
          percent={sonnet.guardrails.percent}
          caption="rules + checks"
          raw={sonnet.guardrails.raw}
          highlight
        />
      </div>
      <h3 className="mt-10 font-display text-xl tracking-[-0.02em]">A stronger model gets more from the rules</h3>
      <p className="mt-2 max-w-[34em]">
        {sonnet.model} followed the written rules almost every time (from {sonnet.bare.percent}% to{" "}
        {sonnet.skills.percent}%), so the checks had little left to catch. The smaller {haiku.model} model, on{" "}
        {haiku.tasks} tasks ({haiku.runs} runs), followed them less (from {haiku.bare.percent}% to{" "}
        {haiku.skills.percent}%), and the checks lifted it to {haiku.guardrails.percent}%.
      </p>
      <p className="mt-4 max-w-[34em]">
        A stronger model alone does not avoid the shortcuts: with no rules, {sonnet.model} finished cleanly in only{" "}
        {sonnet.bare.percent}% of runs. And some mistakes only a check sees. Asked for a site about to go live,{" "}
        {haiku.model} left out its 404 and error pages in {LAUNCH_FILES_MISSED.withoutChecks} runs without the
        checks, and in {LAUNCH_FILES_MISSED.withChecks} with them.
      </p>
      <p className="mt-4 max-w-[34em] text-sm text-ink-2">
        With only three runs per task, read these as a hint, not proof.
      </p>
      <a
        href={`${INSTALL.repo}/tree/main/evals/results`}
        className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 transition-colors duration-(--motion-ui) ease-out hov:text-brand"
      >
        See every run
      </a>
    </section>
  );
}
