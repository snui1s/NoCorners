type Props = { amounts: number[] };

export function Totals({ amounts }: Props) {
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const formatted = total.toFixed(2);
  return <p>{total}</p>;
}
