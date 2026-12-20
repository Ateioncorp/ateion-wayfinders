import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { apiClient } from "./apiClient";
import { sessionHint } from "./sessionHint";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  roles: string[];
  /** Only for deciding what to show. The server checks every request itself. */
  permissions: string[];
}

export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};

export const fetchMe = () => apiClient.get<AuthUser>("/auth/me");

/** The signed-in user. Guests make no request; user is then undefined and isPending false. */
export const useCurrentUser = () => {
  // null while the server's HTML is being taken over, when the answer is not known yet.
  const mayBeSignedIn = useSyncExternalStore(
    sessionHint.subscribe,
    sessionHint.get,
    () => null as boolean | null,
  );
  const query = useQuery({
    queryKey: authKeys.me(),
    queryFn: fetchMe,
    enabled: mayBeSignedIn === true,
  });
  return {
    user: mayBeSignedIn ? query.data : undefined,
    isPending: mayBeSignedIn === null || (mayBeSignedIn && query.isPending),
    isError: mayBeSignedIn === true && query.isError,
    refetch: query.refetch,
  };
};
