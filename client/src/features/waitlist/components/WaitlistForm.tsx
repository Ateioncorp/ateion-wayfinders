"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field } from "@/components/ui/field";
import { showServerErrors } from "@/lib/formErrors";
import { useCurrentUser } from "@/lib/session";
import { joinAsGuest } from "../api";
import { useJoin, useLeave, useMyEntry } from "../hooks";

const guestSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter an email like name@example.com").max(254)),
  adultDeclared: z.boolean().refine(Boolean, "The waitlist is for people who are 18 or older"),
});
type GuestValues = z.infer<typeof guestSchema>;

const PROMISE = "Joining charges nothing and does not commit you to anything.";

function GuestForm({ planCode }: { planCode: string }) {
  const form = useForm<GuestValues>({
    resolver: zodResolver(guestSchema),
    mode: "onTouched",
    defaultValues: { email: "", adultDeclared: false },
  });
  const { errors } = form.formState;
  const join = useMutation({
    mutationFn: joinAsGuest,
    onError: (error) => showServerErrors(error, ["email", "adultDeclared"], form.setError),
  });
  if (join.isSuccess) {
    return (
      <div role="status">
        <p className="font-display text-2xl">You are on the waitlist.</p>
        <p className="mt-2 text-muted-foreground">
          Nothing was charged. We sent you an email with a link to leave at any time.
        </p>
      </div>
    );
  }
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={form.handleSubmit((values) => join.mutate({ ...values, planCode }))}
    >
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <CheckboxField
        label="I am 18 or older"
        error={errors.adultDeclared?.message}
        {...form.register("adultDeclared")}
      />
      <FormError message={errors.root?.message} />
      <Button type="submit" className="w-full" disabled={join.isPending}>
        {join.isPending ? "Joining…" : "Join the waitlist"}
      </Button>
      <p className="text-sm text-muted-foreground">{PROMISE}</p>
    </form>
  );
}

function MemberForm({ planCode, email }: { planCode: string; email: string }) {
  const { data: entry, isPending } = useMyEntry();
  const join = useJoin();
  const leave = useLeave();
  const isBusy = join.isPending || leave.isPending;
  if (isPending) return <p role="status">Checking the waitlist</p>;
  return (
    <div className="space-y-5">
      <p role="status">
        {entry ? (
          <>
            <span className="block font-display text-2xl">You are on the waitlist.</span>
            <span className="mt-1 block text-muted-foreground">
              Your choice is {entry.plan.name}. Nothing was charged.
            </span>
          </>
        ) : (
          <>We will write to {email} when Premium opens.</>
        )}
      </p>
      <FormError message={(join.error ?? leave.error)?.message} />
      {entry?.plan.code !== planCode && (
        <Button className="w-full" disabled={isBusy} onClick={() => join.mutate(planCode)}>
          {entry ? "Change to this plan" : "Join the waitlist"}
        </Button>
      )}
      {entry ? (
        <Button
          variant="outline"
          className="w-full"
          disabled={isBusy}
          onClick={() => leave.mutate(undefined)}
        >
          Leave and delete my entry
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">{PROMISE}</p>
      )}
    </div>
  );
}

export function WaitlistForm({ planCode }: { planCode: string }) {
  const { user, isPending } = useCurrentUser();
  if (isPending) return <div aria-hidden className="h-64" />;
  return user ? (
    <MemberForm planCode={planCode} email={user.email} />
  ) : (
    <GuestForm planCode={planCode} />
  );
}
