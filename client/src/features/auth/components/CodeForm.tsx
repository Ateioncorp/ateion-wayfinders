"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { appCodeSchema, recoveryCodeSchema, type CodeValues } from "../schemas";

interface CodeFormProps {
  kind?: "app" | "recovery";
  submitLabel: string;
  isPending: boolean;
  /** The server's refusal, shown under the field. */
  error: Error | null;
  onCode: (code: string) => void;
}

/** One code from the authenticator app, or one recovery code. */
export function CodeForm({ kind = "app", submitLabel, isPending, error, onCode }: CodeFormProps) {
  const isApp = kind === "app";
  const form = useForm<CodeValues>({
    resolver: zodResolver(isApp ? appCodeSchema : recoveryCodeSchema),
    defaultValues: { code: "" },
  });
  return (
    <form noValidate className="space-y-5" onSubmit={form.handleSubmit(({ code }) => onCode(code))}>
      <Field
        label={isApp ? "6-digit code" : "Recovery code"}
        inputMode={isApp ? "numeric" : "text"}
        autoComplete="one-time-code"
        maxLength={isApp ? 7 : 13}
        className="h-14 text-2xl tracking-[0.2em] tabular-nums"
        error={form.formState.errors.code?.message ?? error?.message}
        {...form.register("code")}
      />
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Checking…" : submitLabel}
      </Button>
    </form>
  );
}
