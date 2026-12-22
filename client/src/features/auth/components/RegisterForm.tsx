"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { showServerErrors } from "@/lib/formErrors";
import { register as registerAccount } from "../api";
import { registerSchema, type RegisterValues } from "../schemas";
import type { GoogleLoginResult } from "../types";
import { PasswordChecklist } from "./PasswordChecklist";
import { AuthShell, textLink } from "./AuthShell";
import { ConsentFields } from "./ConsentFields";
import { GoogleFollowUp, GoogleSignIn } from "./GoogleSignIn";
import { ResendVerification } from "./ResendVerification";

const FIELDS = ["displayName", "email", "password", "adultDeclared", "acceptTerms"] as const;

export function RegisterForm() {
  const [google, setGoogle] = useState<{ result: GoogleLoginResult; idToken: string }>();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched", // after leaving a field, then while correcting it
    defaultValues: {
      displayName: "",
      email: "",
      password: "",
      adultDeclared: false,
      acceptTerms: false,
    },
  });
  const { errors } = form.formState;
  const values = useWatch({ control: form.control });
  const create = useMutation({
    mutationFn: registerAccount,
    onError: (error) => showServerErrors(error, FIELDS, form.setError),
  });

  if (google) return <GoogleFollowUp {...google} />;
  if (create.isSuccess) {
    return (
      <AuthShell
        chapter="path"
        title="Check your email"
        intro={
          <p>
            We sent a link to <strong className="text-foreground">{create.variables.email}</strong>.
            Open it to confirm your address, then log in.
          </p>
        }
      >
        <ResendVerification email={create.variables.email} />
      </AuthShell>
    );
  }

  // One book on the shelf for each finished field, and one more when the whole form is ready.
  const finished = FIELDS.filter(
    (name) => registerSchema.shape[name].safeParse(values[name]).success,
  );
  const saved = finished.length + (finished.length === FIELDS.length ? 1 : 0);

  return (
    <AuthShell
      chapter="library"
      saved={saved}
      caption="A book joins your shelf for each step you finish."
      title="Start your library"
      intro={
        <p>
          Free to join. Already have an account?{" "}
          <Link href="/login" className={textLink}>
            Log in
          </Link>
        </p>
      }
    >
      <GoogleSignIn onResult={setGoogle} />
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit((body) => create.mutate(body))}
      >
        <Field
          label="Your name"
          autoComplete="name"
          error={errors.displayName?.message}
          {...form.register("displayName")}
        />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <div>
          <Field
            label="Password"
            type="password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...form.register("password")}
          />
          <PasswordChecklist
            password={values.password ?? ""}
            details={[values.email ?? "", values.displayName ?? ""]}
          />
        </div>
        <ConsentFields
          adult={form.register("adultDeclared")}
          terms={form.register("acceptTerms")}
          errors={errors}
        />
        <FormError message={errors.root?.message} />
        <Button type="submit" className="w-full" disabled={create.isPending}>
          {create.isPending ? "Creating your account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
