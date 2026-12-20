import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { nextPath } from "@/lib/nextPath";
import { sessionHint } from "@/lib/sessionHint";
import { logout } from "../api";
import { authKeys } from "@/lib/session";
import type { AuthUser } from "../types";

/** What happens after any successful sign-in. */
export const useFinishSignIn = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useCallback(
    (user: AuthUser) => {
      queryClient.setQueryData(authKeys.me(), user);
      sessionHint.set();
      router.push(nextPath(window.location.search));
    },
    [queryClient, router],
  );
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      sessionHint.clear();
      queryClient.clear(); // nothing personal stays behind on a shared computer
      router.push("/");
    },
  });
};
