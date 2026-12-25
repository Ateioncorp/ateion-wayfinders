import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/lib/session";
import {
  fetchMyPathways,
  fetchPathway,
  fetchPathwayProgress,
  fetchPathways,
  startPathway,
  type PathwayProgress,
} from "./api";
import { pathwayKeys } from "./keys";

export const usePathways = () =>
  useQuery({ queryKey: pathwayKeys.list(), queryFn: fetchPathways });

export const usePublicPathway = (slug: string, enabled = true) =>
  useQuery({
    queryKey: pathwayKeys.detail(slug),
    queryFn: () => fetchPathway(slug),
    enabled,
  });

export const usePathwayProgress = (slug: string) => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: pathwayKeys.progress(slug),
    queryFn: () => fetchPathwayProgress(slug),
    enabled: user !== undefined,
  });
};

export const useMyPathways = () => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: pathwayKeys.mine(),
    queryFn: fetchMyPathways,
    enabled: user !== undefined,
  });
};

export const useStartPathway = (slug: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => startPathway(slug),
    onSuccess: (progress: PathwayProgress) => {
      queryClient.setQueryData(pathwayKeys.progress(slug), progress);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: pathwayKeys.mine() }),
        queryClient.invalidateQueries({ queryKey: pathwayKeys.detail(slug) }),
      ]);
    },
  });
};
