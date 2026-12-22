"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { ApiRequestError } from "@/lib/apiClient";
import { showServerErrors } from "@/lib/formErrors";
import { login } from "../api";
import { useFinishSignIn } from "../hooks/useSession";
import { loginSchema, type LoginValues } from "../schemas";
import type { GoogleLoginResult } from "../types";
import { AuthShell, textLink } from "./AuthShell";
import { GoogleFollowUp, GoogleSignIn } from "./GoogleSignIn";
import { MfaStep } from "./MfaStep";
import { ResendVerification } from "./ResendVerification";

export function LoginForm() {
  const finishSignIn = useFinishSignIn();
  const [google, setGoogle] = useState<{ result: GoogleLoginResult; idToken: string }>();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched", // after leaving a field, then while correcting it
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;
  const signIn = useMutation({
    mutationFn: login,
    onSuccess: (result) => {
      if (!result.mfaRequired) finishSignIn(result.user);
    },
    onError: (error) => showServerErrors(error, ["email", "password"], form.setError),
  });

  if (google) return <GoogleFollowUp {...google} />;
  if (signIn.data?.mfaRequired) {
    return <MfaStep challengeToken={signIn.data.challengeToken} onStartAgain={signIn.reset} />;
  }
  // The server answers 403 here only when the password was right but the email is not confirmed.
  const unconfirmed = signIn.error instanceof ApiRequestError && signIn.error.status === 403;

  return (
    <AuthShell
      chapter="library"
      title="Welcome back"
      intro={
        <p>
          New here?{" "}
          <Link href="/register" className={textLink}>
            Create a free account
          </Link>
        </p>
      }
    >
      <GoogleSignIn onResult={setGoogle} />
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit((body) => signIn.mutate(body))}
      >
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <FormError message={errors.root?.message} />
        <Button type="submit" className="w-full" disabled={signIn.isPending}>
          {signIn.isPending ? "Logging in…" : "Log in"}
        </Button>
      </form>
      {unconfirmed && <ResendVerification email={signIn.variables!.email} />}
      <p>
        <Link href="/forgot-password" className={textLink}>
          Forgot your password?
        </Link>
      </p>
    </AuthShell>
  );
}
