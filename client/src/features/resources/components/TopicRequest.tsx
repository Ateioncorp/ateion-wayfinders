"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { requestTopic } from "../api";

/** For a search that found nothing: the request goes to the people who pick resources. */
export function TopicRequest({ topic }: { topic?: string }) {
  const [message, setMessage] = useState(topic ?? "");
  const request = useMutation({ mutationFn: requestTopic });

  if (request.isSuccess) {
    return (
      <p role="status" className="font-semibold">
        Thank you. The people who pick resources will see your request.
      </p>
    );
  }
  return (
    <form
      className="max-w-md space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        request.mutate(message);
      }}
    >
      <Field
        label="Which topic should we add?"
        hint="Please do not include personal details."
        minLength={3}
        maxLength={300}
        required
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />
      <FormError message={request.error?.message} />
      <Button type="submit" disabled={request.isPending}>
        Ask for this topic
      </Button>
    </form>
  );
}
