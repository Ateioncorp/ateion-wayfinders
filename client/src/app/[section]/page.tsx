import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Section } from "@/features/core/Section";
export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (
    ![
      "explore",
      "resource",
      "library",
      "premium",
      "account",
      "admin",
      "login",
      "signup",
      "verify-email",
      "resend-verification",
      "forgot-password",
      "reset-password",
      "about",
      "privacy",
      "terms",
      "takedown",
      "originals",
    ].includes(section)
  )
    notFound();
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Section page={section} />
    </Suspense>
  );
}
