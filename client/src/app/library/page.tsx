import type { Metadata } from "next";
import { Suspense } from "react";
import { LibraryPage } from "@/features/resources/components/LibraryPage";

export const metadata: Metadata = { title: "Your library", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <LibraryPage />
    </Suspense>
  );
}
