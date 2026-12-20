import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/features/admin/components/AdminShell";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <AdminShell>
      <Suspense>{children}</Suspense>
    </AdminShell>
  );
}
