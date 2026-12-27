"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { useSetProgress } from "@/features/resources/hooks/useLibrary";
import { useCurrentUser } from "@/lib/session";

/** Personal progress and notes on one resource. The server scopes every write to the user. */
export function ResourceProgress({ resourceId }: { resourceId: string }) {
  const { user } = useCurrentUser();
  const save = useSetProgress(resourceId);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<string>();

  if (!user) {
    return (
      <p className="text-muted-foreground">
        <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Log in
        </Link>{" "}
        to track progress and keep notes on this resource.
      </p>
    );
  }

  const status = (value: "in_progress" | "completed") => {
    save.mutate(
      { status: value },
      { onSuccess: () => setSaved(value === "completed" ? "Marked completed." : "Marked in progress.") },
    );
  };

  return (
    <section aria-labelledby="progress-title" className="mt-12 border-t pt-8">
      <h2 id="progress-title" className="text-2xl">
        Your progress
      </h2>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button
          variant="outline"
          size="sm"
          disabled={save.isPending}
          onClick={() => status("in_progress")}
        >
          In progress
        </Button>
        <Button size="sm" disabled={save.isPending} onClick={() => status("completed")}>
          Mark completed
        </Button>
      </div>
      <div className="mt-5 max-w-xl space-y-3">
        <TextareaField
          label="Private note"
          hint="Only you can see your notes."
          rows={3}
          maxLength={2000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={save.isPending}
          onClick={() =>
            save.mutate({ note }, { onSuccess: () => setSaved("Note saved.") })
          }
        >
          Save note
        </Button>
      </div>
      {saved && (
        <p role="status" className="mt-3 font-semibold">
          {saved}
        </p>
      )}
      {save.error && (
        <p role="alert" className="mt-3 text-destructive">
          {save.error.message}
        </p>
      )}
    </section>
  );
}
