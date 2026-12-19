"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Script from "next/script";
import { useCallback, useRef } from "react";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { loginWithGoogle } from "../api";
import { useFinishSignIn } from "../hooks/useSession";
import { consentSchema, type ConsentValues } from "../schemas";
import type { GoogleLoginResult } from "../types";
import { AuthShell } from "./AuthShell";
import { ConsentFields } from "./ConsentFields";
import { MfaStep } from "./MfaStep";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

interface GoogleSignInProps {
  /** Called when one more step is needed. A complete sign-in is finished here. */
  onResult: (next: { result: GoogleLoginResult; idToken: string }) => void;
}

/** Google's own button. Shows nothing until NEXT_PUBLIC_GOOGLE_CLIENT_ID is set. */
export function GoogleSignIn({ onResult }: GoogleSignInProps) {
  const button = useRef<HTMLDivElement>(null);
  const finishSignIn = useFinishSignIn();
  const { mutate, error } = useMutation({
    mutationFn: (idToken: string) => loginWithGoogle({ idToken }),
    onSuccess: (result, idToken) => {
      if ("user" in result) finishSignIn(result.user);
      else onResult({ result, idToken });
    },
  });

  // onReady runs when the script loads and again each time this component is shown.
  const showButton = useCallback(() => {
    if (!CLIENT_ID || !button.current || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: ({ credential }) => mutate(credential),
    });
    window.google.accounts.id.renderButton(button.current, {
      theme: "outline",
      size: "large",
      text: "continue_with",
      width: Math.min(button.current.offsetWidth, 400),
    });
  }, [mutate]);

  if (!CLIENT_ID) return null;
  return (
    <div className="space-y-5">
      <Script src="https://accounts.google.com/gsi/client" onReady={showButton} />
      <div ref={button} className="min-h-11" />
      <FormError message={error?.message} />
      <p className="flex items-center gap-4 text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or use your email
      </p>
    </div>
  );
}

/** What Google sign-in still needs: the 18+ declaration for a new account, or a code. */
export function GoogleFollowUp({ result, idToken }: Parameters<GoogleSignInProps["onResult"]>[0]) {
  const finishSignIn = useFinishSignIn();
  const form = useForm<ConsentValues>({
    resolver: zodResolver(consentSchema),
    defaultValues: { adultDeclared: false, acceptTerms: false },
  });
  const create = useMutation({
    mutationFn: (consent: ConsentValues) => loginWithGoogle({ idToken, ...consent }),
    onSuccess: (next) => {
      if ("user" in next) finishSignIn(next.user);
    },
  });

  if ("challengeToken" in result) {
    return (
      <MfaStep
        challengeToken={result.challengeToken}
        onStartAgain={() => window.location.reload()}
      />
    );
  }
  return (
    <AuthShell
      chapter="route"
      title="One last thing"
      intro={<p>Confirm these two points and your account is ready.</p>}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit((consent) => create.mutate(consent))}
      >
        <ConsentFields
          adult={form.register("adultDeclared")}
          terms={form.register("acceptTerms")}
          errors={form.formState.errors}
        />
        <FormError message={create.error?.message} />
        <Button type="submit" className="w-full" disabled={create.isPending}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
