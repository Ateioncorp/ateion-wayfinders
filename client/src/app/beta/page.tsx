import type { Metadata } from "next";
import { BetaPage } from "@/features/beta/components/BetaPage";

export const metadata: Metadata = { title: "Beta", robots: { index: false } };

export default function Page() {
  return <BetaPage />;
}
