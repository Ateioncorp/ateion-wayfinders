import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/lib/session";
import { fetchMyEntry, joinAsUser, leaveAsUser, type WaitlistEntry } from "./api";
import { waitlistKeys } from "./keys";
import { plansQuery } from "./queries";

export const usePlans = () => useQuery(plansQuery);

export const useMyEntry = () => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: waitlistKeys.mine(),
    queryFn: fetchMyEntry,
    enabled: user !== undefined,
  });
};

const useEntryChange = <T>(mutationFn: (input: T) => Promise<WaitlistEntry | null>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (entry) => queryClient.setQueryData(waitlistKeys.mine(), entry),
  });
};
export const useJoin = () => useEntryChange((planCode: string) => joinAsUser(planCode));
export const useLeave = () => useEntryChange(() => leaveAsUser());
