"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { loginWithMfa } from "../api";
import { useFinishSignIn } from "../hooks/useSession";
import { AuthShell } from "./AuthShell";
import { CodeForm } from "./CodeForm";

interface MfaStepProps {
  challengeToken: string;
  onStartAgain: () => void;
}

export function MfaStep({ challengeToken, onStartAgain }: MfaStepProps) {
  const finishSignIn = useFinishSignIn();
  const [kind, setKind] = useState<"app" | "recovery">("app");
  const confirm = useMutation({
    mutationFn: (code: string) =>
      loginWithMfa({ challengeToken, ...(kind === "app" ? { code } : { recoveryCode: code }) }),
    onSuccess: ({ user }) => finishSignIn(user),
  });

  return (
    <AuthShell
      chapter="library"
      title={kind === "app" ? "Enter your code" : "Use a recovery code"}
      intro={
        <p>
          {kind === "app"
            ? "Open your authenticator app and type the 6 digits for Wayfinders."
            : "Type one of the codes you saved when you turned on two-step verification. Each works once."}
        </p>
      }
    >
      <CodeForm
        key={kind}
        kind={kind}
        submitLabel="Log in"
        isPending={confirm.isPending}
        error={confirm.error}
        onCode={(code) => confirm.mutate(code)}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            confirm.reset();
            setKind(kind === "app" ? "recovery" : "app");
          }}
        >
          {kind === "app" ? "Use a recovery code" : "Use my authenticator app"}
        </Button>
        <Button variant="ghost" size="sm" onClick={onStartAgain}>
          Start again
        </Button>
      </div>
    </AuthShell>
  );
}
