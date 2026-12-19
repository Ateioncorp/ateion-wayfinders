import type { Metadata } from "next";
import { AccountPage } from "@/features/auth/components/AccountPage";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function Page() {
  return <AccountPage />;
}
