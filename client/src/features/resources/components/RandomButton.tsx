"use client";

import { useMutation } from "@tanstack/react-query";
import { Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { fetchRandomResource } from "../api";

/** Picks one published resource on the server, so nobody is tracked for it. */
export function RandomButton({ className }: { className?: string }) {
  const router = useRouter();
  const pick = useMutation({
    mutationFn: fetchRandomResource,
    onSuccess: (resource) => {
      if (resource) router.push(`/resources/${resource.slug}`);
    },
  });

  return (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        disabled={pick.isPending}
        onClick={() => pick.mutate()}
      >
        <Shuffle aria-hidden className="size-4" />
        Surprise me
      </Button>
      {pick.isSuccess && !pick.data && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          Nothing to explore yet.
        </p>
      )}
      <FormError message={pick.error?.message} />
    </div>
  );
}
