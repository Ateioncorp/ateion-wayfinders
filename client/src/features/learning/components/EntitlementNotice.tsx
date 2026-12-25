"use client";

import { BadgeCheck } from "lucide-react";
import { useMyEntitlements } from "@/features/resources/hooks/useLibrary";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

/** Shown to a signed-in person with an active entitlement. The server still checks every request. */
export function EntitlementNotice() {
  const { data, isPending } = useMyEntitlements();
  if (isPending || !data?.premium) return null;
  const plans = [...new Set(data.entitlements.map(({ plan }) => plan.name))];
  const ends = data.entitlements
    .map(({ endsAt }) => endsAt)
    .filter((endsAt): endsAt is string => Boolean(endsAt))
    .sort()[0];
  return (
    <p
      role="status"
      className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-md border border-art-sage bg-card px-4 py-2 font-semibold text-foreground"
    >
      <BadgeCheck aria-hidden className="size-5 text-primary" />
      <span>
        Premium is active on your account: {plans.join(", ")}
        {ends ? `, until ${day.format(new Date(ends))}` : ""}
      </span>
    </p>
  );
}
