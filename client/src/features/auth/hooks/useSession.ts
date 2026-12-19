import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { sessionHint } from "@/lib/sessionHint";
import { logout } from "../api";
import { authKeys } from "../keys";
import type { AuthUser } from "../types";

/** What happens after any successful sign-in. */
export const useFinishSignIn = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useCallback(
    (user: AuthUser) => {
      queryClient.setQueryData(authKeys.me(), user);
      sessionHint.set();
      router.push("/account");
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
      queryClient.removeQueries({ queryKey: authKeys.all });
      router.push("/");
    },
  });
};
