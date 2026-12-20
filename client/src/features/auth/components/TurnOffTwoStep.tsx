"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { disableMfa } from "../api";
import { authKeys } from "@/lib/session";
import { CodeForm } from "./CodeForm";

/** Asks for a code first, so someone at an unlocked computer cannot turn it off. */
export function TurnOffTwoStep() {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<"app" | "recovery">();
  const turnOff = useMutation({
    mutationFn: (code: string) =>
      disableMfa(kind === "recovery" ? { recoveryCode: code } : { code }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.me() }),
  });
  const show = (next: typeof kind) => {
    turnOff.reset();
    setKind(next);
  };

  if (!kind) {
    return (
      <Button variant="ghost" className="-ml-6" onClick={() => show("app")}>
        Turn off two-step verification
      </Button>
    );
  }
  return (
    <div className="max-w-sm space-y-3 border-t pt-5">
      <p>
        After this, your password or Google account is all it takes to log in. Your recovery codes
        stop working.
      </p>
      <CodeForm
        key={kind}
        kind={kind}
        submitLabel="Turn off"
        isPending={turnOff.isPending}
        error={turnOff.error}
        onCode={(code) => turnOff.mutate(code)}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" size="sm" onClick={() => show(kind === "app" ? "recovery" : "app")}>
          {kind === "app" ? "Use a recovery code" : "Use my authenticator app"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => show(undefined)}>
          Keep it on
        </Button>
      </div>
    </div>
  );
}
