"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useLogout } from "../hooks/useSession";

export function AccountNav() {
  const { user, isPending } = useCurrentUser();
  const logout = useLogout();

  // Keeps its width while the answer is unknown, so the header does not jump.
  if (isPending) return <div aria-hidden className="h-10 w-24 sm:w-52" />;
  if (user) {
    return (
      <>
        <Link
          href="/account"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "max-w-36 px-3" })}
        >
          <span className="truncate">{user.displayName}</span>
        </Link>
        <Button
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          Log out
        </Button>
      </>
    );
  }
  return (
    <>
      <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        Log in
      </Link>
      <Link
        href="/register"
        className={buttonVariants({ size: "sm", className: "hidden sm:inline-flex" })}
      >
        Start learning
      </Link>
    </>
  );
}
