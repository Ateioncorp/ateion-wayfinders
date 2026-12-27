"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { pageWidth } from "@/components/shared/PageHeader";
import { SignInGate } from "@/components/shared/SignInGate";
import { StateMessage } from "@/components/shared/StateMessage";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SECTIONS = [
  {
    href: "/admin/resources",
    label: "Resources",
    anyOf: ["resource:edit", "resource:review", "resource:publish"],
  },
  { href: "/admin/import", label: "Import a CSV", anyOf: ["resource:edit"] },
  { href: "/admin/categories", label: "Categories", anyOf: ["category:manage"] },
  { href: "/admin/quality-labels", label: "Quality labels", anyOf: ["quality:manage"] },
  { href: "/admin/collections", label: "Collections", anyOf: ["collection:manage"] },
  { href: "/admin/pathways", label: "Pathways", anyOf: ["pathway:manage"] },
  { href: "/admin/plans", label: "Plans", anyOf: ["plan:manage"] },
  { href: "/admin/entitlements", label: "Entitlements", anyOf: ["plan:manage"] },
  { href: "/admin/users", label: "Users and roles", anyOf: ["user:manage"] },
  { href: "/admin/waitlist", label: "Waitlist", anyOf: ["waitlist:manage"] },
  { href: "/admin/beta", label: "Beta", anyOf: ["beta:manage"] },
  { href: "/admin/analytics", label: "Analytics", anyOf: ["analytics:view"] },
  {
    href: "/admin/link-health",
    label: "Link health",
    anyOf: ["resource:edit", "resource:review", "resource:publish"],
  },
  { href: "/admin/reports", label: "Reports", anyOf: ["report:manage"] },
];

/** Decides what to show. Every admin request is checked again by the server. */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <SignInGate title="Log in to continue">
      {({ permissions, mfaEnabled }) => {
        if (permissions.length === 0) {
          return (
            <StateMessage
              title="This page is for the Wayfinders team"
              action={
                <Link href="/home" className={buttonVariants()}>
                  Go to the library
                </Link>
              }
            />
          );
        }
        if (!mfaEnabled) {
          return (
            <StateMessage
              title="Turn on two-step verification first"
              description="The admin tools only open for accounts that use it."
              action={
                <Link href="/account" className={buttonVariants()}>
                  Go to my account
                </Link>
              }
            />
          );
        }
        const sections = SECTIONS.filter(({ anyOf }) =>
          anyOf.some((permission) => permissions.includes(permission)),
        );
        return (
          <div className={cn(pageWidth, "grid gap-8 lg:grid-cols-[12rem_1fr] lg:gap-12")}>
            <nav aria-label="Admin">
              <ul className="flex gap-x-6 gap-y-1 overflow-x-auto lg:flex-col">
                {sections.map(({ href, label }) => (
                  <li key={href} className="shrink-0">
                    <Link
                      href={href}
                      aria-current={pathname.startsWith(href) ? "page" : undefined}
                      className="block border-b-3 border-transparent py-2 font-semibold text-muted-foreground hover:text-foreground aria-[current=page]:border-art-clay aria-[current=page]:text-foreground lg:border-b-0 lg:border-l-3 lg:pl-4"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="min-w-0">{children}</div>
          </div>
        );
      }}
    </SignInGate>
  );
}
