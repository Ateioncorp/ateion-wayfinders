import type { Metadata } from "next";
import { LeaveWaitlist } from "@/features/waitlist/components/LeaveWaitlist";

export const metadata: Metadata = {
  title: "Leave the waitlist",
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function Page({ searchParams }: PageProps<"/waitlist/leave">) {
  const { token } = await searchParams;
  return <LeaveWaitlist token={[token].flat()[0] ?? ""} />;
}
