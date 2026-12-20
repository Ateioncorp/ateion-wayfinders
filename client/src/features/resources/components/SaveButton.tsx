"use client";

import { Bookmark } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { loginPath } from "@/lib/nextPath";
import { useCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { useSavedIds, useToggleSaved } from "../hooks/useLibrary";

interface SaveButtonProps {
  id: string;
  title: string;
  /** "icon" sits on a card's cover, "full" has its label. */
  look?: "icon" | "full";
}

export function SaveButton({ id, title, look = "icon" }: SaveButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isPending } = useCurrentUser();
  const { data: savedIds } = useSavedIds();
  const toggle = useToggleSaved(id);
  const isSaved = savedIds?.includes(id) ?? false;

  const press = () => {
    if (user) toggle.mutate(!isSaved);
    else router.push(loginPath(pathname));
  };
  const icon = (
    <Bookmark
      aria-hidden
      className={cn("size-5 transition-transform", isSaved && "scale-110 fill-current")}
    />
  );
  if (look === "full") {
    return (
      <Button variant="outline" aria-pressed={isSaved} disabled={isPending} onClick={press}>
        {icon}
        {isSaved ? "Saved" : "Save"}
      </Button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={`Save ${title}`}
      disabled={isPending}
      onClick={press}
      className={cn(
        "grid size-11 cursor-pointer place-items-center rounded-full bg-card text-foreground transition-transform hover:scale-110 active:scale-95",
        isSaved && "bg-premium text-premium-foreground",
      )}
    >
      {icon}
    </button>
  );
}
