"use client";

import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <StateMessage
      isError
      title="Something went wrong"
      description="Please try again. If it keeps happening, come back in a few minutes."
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}
