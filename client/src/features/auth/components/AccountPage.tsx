"use client";

import Link from "next/link";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EntitlementNotice } from "@/features/learning/components/EntitlementNotice";
import { useCurrentUser } from "@/lib/session";
import { useLogout } from "../hooks/useSession";
import { DataSettings } from "./DataSettings";
import { NameSettings } from "./NameSettings";
import { TwoStepSettings } from "./TwoStepSettings";

export function AccountPage() {
  const { user, isPending, isError, refetch } = useCurrentUser();
  const logout = useLogout();

  if (isPending) {
    return (
      <div role="status" className="mx-auto max-w-3xl space-y-6 px-4 py-16 sm:px-6">
        <span className="sr-only">Loading your account</span>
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
        title="Log in to see your account"
        action={
          <Link href="/login" className={buttonVariants()}>
            Log in
          </Link>
        }
      />
    );
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-4xl leading-tight break-words sm:text-5xl">Hello, {user.displayName}</h1>
      <p className="mt-3 text-lg break-words text-muted-foreground">{user.email}</p>
      {user.permissions.length > 0 && (
        <Link href="/admin/resources" className={buttonVariants({ className: "mt-6" })}>
          Open the admin tools
        </Link>
      )}
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/library" className="font-semibold underline underline-offset-4">
          Your library
        </Link>
        <Link href="/pathways" className="font-semibold underline underline-offset-4">
          Learning pathways
        </Link>
        <Link href="/beta" className="font-semibold underline underline-offset-4">
          Beta feedback and surveys
        </Link>
      </div>
      <div className="mt-6">
        <EntitlementNotice />
      </div>
      <NameSettings name={user.displayName} />
      <TwoStepSettings
        isOn={user.mfaEnabled}
        isStaff={user.roles.some((role) => role !== "learner")}
      />
      <DataSettings email={user.email} />
      <Button
        variant="outline"
        className="mt-10"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Log out
      </Button>
    </div>
  );
}
