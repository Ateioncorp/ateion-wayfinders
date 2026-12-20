"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/FormError";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, TextareaField } from "@/components/ui/field";
import { apiClient } from "@/lib/apiClient";
import { showServerErrors } from "@/lib/formErrors";
import { takedownSchema, type TakedownValues } from "../schemas";

const sendTakedown = (values: TakedownValues) =>
  apiClient.post<null>("/reports", { type: "takedown", ...values });

export function TakedownForm({ page }: { page: string }) {
  const form = useForm<TakedownValues>({
    resolver: zodResolver(takedownSchema),
    mode: "onTouched",
    defaultValues: { page, name: "", email: "", message: "", isOwner: false },
  });
  const { errors } = form.formState;
  const send = useMutation({
    mutationFn: sendTakedown,
    onError: (error) =>
      showServerErrors(error, ["page", "name", "email", "message", "isOwner"], form.setError),
  });
  if (send.isSuccess) {
    return (
      <StateMessage
        title="We have your request"
        description="A person will review it and may write to the email you gave."
      />
    );
  }
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={form.handleSubmit((values) => send.mutate(values))}
    >
      <Field
        label="Page on Wayfinders"
        hint="Paste the link of the resource page."
        error={errors.page?.message}
        {...form.register("page")}
      />
      <Field
        label="Your name"
        autoComplete="name"
        error={errors.name?.message}
        {...form.register("name")}
      />
      <Field
        label="Your email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <TextareaField
        label="What is the problem?"
        hint="Name the work, say who owns it, and tell us what should change."
        rows={6}
        error={errors.message?.message}
        {...form.register("message")}
      />
      <CheckboxField
        label="I own the rights or act for the owner, and what I wrote here is true"
        error={errors.isOwner?.message}
        {...form.register("isOwner")}
      />
      <FormError message={errors.root?.message} />
      <Button type="submit" disabled={send.isPending}>
        {send.isPending ? "Sending…" : "Send the request"}
      </Button>
    </form>
  );
}
