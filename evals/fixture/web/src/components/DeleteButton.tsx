type Props = { onDelete: () => void };

export function DeleteButton({ onDelete }: Props) {
  return (
    <button type="button" className="btn" onClick={onDelete}>
      Delete
    </button>
  );
}
