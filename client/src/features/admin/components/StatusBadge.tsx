import { cn } from "@/lib/utils";
import { RIGHTS, STATUSES } from "../labels";

const COLOURS: Record<string, string> = {
  published: "bg-ring text-background",
  cleared: "bg-secondary text-secondary-foreground",
  takedown: "bg-destructive text-destructive-foreground",
  restricted: "bg-premium text-premium-foreground",
};

/** The word carries the meaning; the colour only helps to scan. */
export function StatusBadge({ value }: { value: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-sm px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
        COLOURS[value] ?? "bg-muted text-foreground",
      )}
    >
      {STATUSES[value] ?? RIGHTS[value] ?? value}
    </span>
  );
}
