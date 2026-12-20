"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { FormError } from "@/components/shared/FormError";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { showServerErrors } from "@/lib/formErrors";
import { sessionHint } from "@/lib/sessionHint";
import { resetPassword } from "../api";
import { authKeys } from "@/lib/session";
import { newPasswordSchema, type NewPasswordValues } from "../schemas";
import { PasswordChecklist } from "./PasswordChecklist";
import { AuthShell, textLink } from "./AuthShell";

export function ResetPasswordForm({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const form = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    mode: "onTouched", // after leaving a field, then while correcting it
    defaultValues: { password: "" },
  });
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "password" });
  const save = useMutation({
    mutationFn: ({ password }: NewPasswordValues) => resetPassword({ token, password }),
    onSuccess: () => {
      // The server signed out every device, including this one.
      sessionHint.clear();
      queryClient.removeQueries({ queryKey: authKeys.all });
    },
    onError: (error) => showServerErrors(error, ["password"], form.setError),
  });

  if (save.isSuccess) {
    return (
      <AuthShell
        chapter="route"
        title="Password changed"
        intro={<p>All your devices were logged out. Log in with the new password.</p>}
      >
        <Link href="/login" className={buttonVariants()}>
          Log in
        </Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell
      chapter="question"
      title="Choose a new password"
      intro={<p>This logs out all your devices.</p>}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit((body) => save.mutate(body))}
      >
        <div>
          <Field
            label="New password"
            type="password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...form.register("password")}
          />
          <PasswordChecklist password={password} />
        </div>
        <FormError message={errors.root?.message} />
        <Button type="submit" className="w-full" disabled={save.isPending}>
          Change password
        </Button>
      </form>
      <p>
        <Link href="/forgot-password" className={textLink}>
          Send me a new link
        </Link>
      </p>
    </AuthShell>
  );
}
