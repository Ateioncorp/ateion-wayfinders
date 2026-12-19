import type { Metadata } from "next";
import { VerifyEmail } from "@/features/auth/components/VerifyEmail";

// The link's token must not reach other sites through the Referer header.
export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function Page({ searchParams }: PageProps<"/verify-email">) {
  const { token } = await searchParams;
  return <VerifyEmail token={typeof token === "string" ? token : ""} />;
}
