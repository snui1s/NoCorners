type Props = { percent: number; caption: string; raw?: string; highlight?: boolean };

export function Figure({ percent, caption, raw, highlight = false }: Props) {
  return (
    <div tabIndex={0} role="group" aria-label={`${percent}% ${caption}`} className="group border-t border-ink pt-3">
      <div
        className={`font-display text-[clamp(3.4rem,9vw,6rem)] leading-[0.95] tracking-[-0.04em] tabular-nums ${highlight ? "text-accent" : ""}`}
      >
        {percent}%
      </div>
      <div className="text-[15px] text-ink-2">{caption}</div>
      {raw ? (
        <span
          data-raw
          className="mt-1.5 block font-mono text-[13px] text-ink-2 opacity-100 transition-[opacity,translate] duration-(--duration-ui) ease-out md:pointer-fine:-translate-y-1 md:pointer-fine:opacity-0 md:pointer-fine:group-hover:translate-y-0 md:pointer-fine:group-hover:opacity-100 md:pointer-fine:group-focus-visible:translate-y-0 md:pointer-fine:group-focus-visible:opacity-100"
        >
          {raw}
        </span>
      ) : null}
    </div>
  );
}
