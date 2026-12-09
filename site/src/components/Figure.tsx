type Props = {
  percent: number;
  caption: string;
  raw?: string;
  highlight?: boolean;
};

export function Figure({ percent, caption, raw, highlight = false }: Props) {
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={`${percent}% ${caption}`}
      className="group"
    >
      <div
        className={`font-display text-[clamp(3.4rem,9vw,6rem)] leading-none tracking-[-0.03em] tabular-nums ${highlight ? "text-brand" : ""}`}
      >
        {percent}%
      </div>
      <div className="text-sm text-ink-2">{caption}</div>
      {raw ? (
        <span
          data-raw
          className="mt-2 block font-mono text-xs text-code opacity-100 transition-opacity duration-(--motion-exit) ease-out wide:pointer-fine:opacity-0 wide:pointer-fine:group-hover:opacity-100 wide:pointer-fine:group-hover:duration-(--motion-enter) wide:pointer-fine:group-focus-visible:opacity-100 wide:pointer-fine:group-focus-visible:duration-(--motion-enter)"
        >
          {raw}
        </span>
      ) : null}
    </div>
  );
}
