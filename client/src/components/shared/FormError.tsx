/** A message about the whole form. Field errors sit next to their field. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-3 text-[0.9375rem] text-destructive"
    >
      {message}
    </p>
  );
}
