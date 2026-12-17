import type { ReactNode } from "react";

interface StateMessageProps {
  title: string;
  description?: string;
  /** The useful next step, for example a button or link. */
  action?: ReactNode;
  /** Set for errors, so screen readers announce them. */
  isError?: boolean;
}

/** One look for empty results, errors and "not found". */
export function StateMessage({ title, description, action, isError = false }: StateMessageProps) {
  return (
    <div
      role={isError ? "alert" : undefined}
      className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center"
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      {description && <p className="text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
