"use client";

import { useMutation } from "@tanstack/react-query";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { leaveWithToken } from "../api";

/** A button, not an automatic action: email programs open links to check them. */
export function LeaveWaitlist({ token }: { token: string }) {
  const leave = useMutation({ mutationFn: leaveWithToken });
  if (leave.isSuccess) {
    return (
      <StateMessage
        title="You left the waitlist"
        description="Your entry and email address are deleted from it."
      />
    );
  }
  return (
    <StateMessage
      isError={leave.isError}
      title={leave.error?.message ?? "Leave the Premium waitlist?"}
      description="This deletes your entry. You can join again later."
      action={
        <Button disabled={leave.isPending || !token} onClick={() => leave.mutate(token)}>
          Leave the waitlist
        </Button>
      }
    />
  );
}
