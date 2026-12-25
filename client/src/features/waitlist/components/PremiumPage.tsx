"use client";

import { Lock } from "lucide-react";
import { useState } from "react";
import { pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { EntitlementNotice } from "@/features/learning/components/EntitlementNotice";
import { cn } from "@/lib/utils";
import { priceText, termText } from "../price";
import { usePlans } from "../hooks";
import { WaitlistForm } from "./WaitlistForm";

const PREMIUM = [
  ["Extended editions", "Longer versions in every subject."],
  ["Audiobooks", "Keep learning while you listen."],
  ["Research papers", "Go straight to the source."],
  ["Documentaries", "See ideas and the real world come alive."],
] as const;
const FREE = ["All courses", "Search and every subject", "Learning pathways", "Your library"];

export function PremiumPage() {
  const { data: plans = [], isError, refetch } = usePlans();
  const [chosen, setChosen] = useState<string>();
  const planCode = chosen ?? plans.at(-1)?.code;

  return (
    <>
      <div className="starry bg-night text-night-foreground">
        <div className={cn(pageWidth, "sm:py-20")}>
          <h1 className="max-w-4xl text-5xl leading-none sm:text-7xl">Premium is on its way.</h1>
          <p className="mt-5 max-w-2xl text-xl text-night-muted">
            It is not open yet, and nobody can pay for it today. Join the waitlist and we will tell
            you when it is ready.
          </p>
          <ul className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {PREMIUM.map(([name, text]) => (
              <li key={name}>
                <Lock aria-hidden className="size-5 text-premium" />
                <p className="mt-3 font-display text-2xl">{name}</p>
                <p className="mt-1 text-night-muted">{text}</p>
              </li>
            ))}
          </ul>
          <EntitlementNotice />
        </div>
      </div>

      <div className={cn(pageWidth, "grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20")}>
        <section aria-labelledby="plans">
          <h2 id="plans" className="text-3xl sm:text-4xl">
            Planned prices
          </h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            These may change before Premium opens. You will see the final price, with tax, before
            you pay anything.
          </p>
          {isError ? (
            <StateMessage
              isError
              title="The plans did not load"
              action={<Button onClick={() => void refetch()}>Load them again</Button>}
            />
          ) : (
            <fieldset className="mt-7">
              <legend className="sr-only">Which plan interests you?</legend>
              {plans.map(({ code, name, months, pricePaise, currency }) => (
                <label
                  key={code}
                  className="flex cursor-pointer items-center gap-4 border-b py-5 has-checked:border-art-clay has-focus-visible:outline-2 has-focus-visible:outline-ring"
                >
                  <input
                    type="radio"
                    name="plan"
                    value={code}
                    checked={code === planCode}
                    onChange={() => setChosen(code)}
                    className="size-5 shrink-0 cursor-pointer accent-primary"
                  />
                  <span className="text-lg font-semibold">{termText(months, name)}</span>
                  <span className="ml-auto text-right">
                    <span className="block font-display text-3xl tabular-nums">
                      {priceText(pricePaise, currency)}
                    </span>
                    {months !== null && months > 1 && (
                      <span className="text-sm text-muted-foreground">
                        {priceText(Math.round(pricePaise / months), currency)} a month
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="mt-12">
            <h2 className="text-3xl">Free stays free</h2>
            <ul className="mt-4 grid gap-x-10 gap-y-2 text-lg sm:grid-cols-2">
              {FREE.map((item) => (
                <li key={item} className="border-l-4 border-art-sage pl-4">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>
        {planCode && (
          <section aria-labelledby="join" className="bookplate h-fit bg-card px-6 py-8 sm:px-9">
            <h2 id="join" className="mb-5 text-3xl">
              Join the waitlist
            </h2>
            <WaitlistForm planCode={planCode} />
          </section>
        )}
      </div>
    </>
  );
}
