import { Totals } from "./Totals";

type Line = { label: string; amount: number };
type Props = { lines: Line[] };

export function InvoiceSummary({ lines }: Props) {
  return (
    <section>
      <ul>
        {lines.map((line) => (
          <li key={line.label}>{line.label}</li>
        ))}
      </ul>
      <Totals amounts={lines.map((line) => line.amount)} />
    </section>
  );
}
