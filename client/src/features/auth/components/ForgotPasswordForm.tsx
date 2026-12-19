"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { showServerErrors } from "@/lib/formErrors";
import { forgotPassword } from "../api";
import { emailSchema, type EmailValues } from "../schemas";
import { AuthShell, textLink } from "./AuthShell";

export function ForgotPasswordForm() {
  const form = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    mode: "onTouched", // after leaving a field, then while correcting it
    defaultValues: { email: "" },
  });
  const { errors } = form.formState;
  const send = useMutation({
    mutationFn: ({ email }: EmailValues) => forgotPassword(email),
    onError: (error) => showServerErrors(error, ["email"], form.setError),
  });

  if (send.isSuccess) {
    return (
      <AuthShell
        chapter="route"
        title="Check your email"
        intro={
          <p>
            If {send.variables.email} has an account, a link to choose a new password is on its way.
            It works for one hour.
          </p>
        }
      />
    );
  }
  return (
    <AuthShell
      chapter="question"
      title="Forgot your password?"
      intro={<p>Enter your email and we will send you a link to choose a new one.</p>}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit((body) => send.mutate(body))}
      >
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <FormError message={errors.root?.message} />
        <Button type="submit" className="w-full" disabled={send.isPending}>
          Send the link
        </Button>
      </form>
      <p>
        <Link href="/login" className={textLink}>
          Back to log in
        </Link>
      </p>
    </AuthShell>
  );
}
