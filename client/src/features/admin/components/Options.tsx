export function Options({ from }: { from: Record<string, string> }) {
  return Object.entries(from).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}
