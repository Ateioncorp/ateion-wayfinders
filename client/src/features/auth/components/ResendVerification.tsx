"use client";

import { useMutation } from "@tanstack/react-query";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { resendVerification } from "../api";

export function ResendVerification({ email }: { email: string }) {
  const resend = useMutation({ mutationFn: () => resendVerification(email) });
  if (resend.isSuccess) {
    return <p role="status">A new link is on its way. Only the newest link works.</p>;
  }
  return (
    <div className="space-y-4">
      <FormError message={resend.error?.message} />
      <Button variant="outline" disabled={resend.isPending} onClick={() => resend.mutate()}>
        Send the link again
      </Button>
    </div>
  );
}
