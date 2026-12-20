"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { loginPath } from "@/lib/nextPath";
import { useCurrentUser, type AuthUser } from "@/lib/session";

interface SignInGateProps {
  /** Asked of guests, for example "Log in to see your library". */
  title: string;
  description?: string;
  children: (user: AuthUser) => ReactNode;
}

/** Shows a page to signed-in people. The server refuses the data itself to everyone else. */
export function SignInGate({ title, description, children }: SignInGateProps) {
  const pathname = usePathname();
  const { user, isPending, isError, refetch } = useCurrentUser();

  if (isPending) {
    return (
      <div role="status" className="mx-auto max-w-5xl space-y-6 px-4 py-16 sm:px-6">
        <span className="sr-only">Loading</span>
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (isError) {
    return (
      <StateMessage
        isError
        title="Your account did not load"
        action={<Button onClick={() => void refetch()}>Load it again</Button>}
      />
    );
  }
  if (!user) {
    return (
      <StateMessage
        title={title}
        description={description}
        action={
          <Link href={loginPath(pathname)} className={buttonVariants()}>
            Log in
          </Link>
        }
      />
    );
  }
  return children(user);
}
