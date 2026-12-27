import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/lib/session";
import {
  fetchBetaStatus,
  fetchBetaSurveys,
  respondToBetaSurvey,
  submitBetaFeedback,
  type BetaFeedbackKind,
} from "./api";
import { betaKeys } from "./keys";

export const useBetaStatus = (enabled = true) => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: betaKeys.status(),
    queryFn: fetchBetaStatus,
    enabled: enabled && user !== undefined,
  });
};

export const useBetaSurveys = (enabled = true) => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: betaKeys.surveys(),
    queryFn: fetchBetaSurveys,
    enabled: enabled && user !== undefined,
  });
};

export const useSubmitBetaFeedback = () =>
  useMutation({
    mutationFn: (body: { kind: BetaFeedbackKind; message: string }) => submitBetaFeedback(body),
  });

export const useRespondToSurvey = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers: string[]) => respondToBetaSurvey(id, answers),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: betaKeys.surveys() }),
  });
};
