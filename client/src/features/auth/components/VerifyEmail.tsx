"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { FormError } from "@/components/shared/FormError";
import { Button, buttonVariants } from "@/components/ui/button";
import { verifyEmail } from "../api";
import { AuthShell } from "./AuthShell";

/** Confirms on a click, not on load: mail scanners open links, and each link works once. */
export function VerifyEmail({ token }: { token: string }) {
  const verify = useMutation({ mutationFn: () => verifyEmail(token) });
  if (verify.isSuccess) {
    return (
      <AuthShell chapter="route" title="You're in" intro={<p>Your email is confirmed.</p>}>
        <Link href="/login" className={buttonVariants()}>
          Log in
        </Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell
      chapter="question"
      title="Confirm your email"
      intro={<p>One click and your account is ready to use.</p>}
    >
      <FormError message={verify.error?.message} />
      {verify.isError && (
        <p className="text-muted-foreground">
          To get a new link, log in with your email and password. We will offer to send one.
        </p>
      )}
      <Button disabled={verify.isPending || !token} onClick={() => verify.mutate()}>
        Confirm my email
      </Button>
      {!token && <FormError message="This link is incomplete. Open it again from the email." />}
    </AuthShell>
  );
}
