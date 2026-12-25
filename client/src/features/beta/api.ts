import { apiClient } from "@/lib/apiClient";

export interface BetaStatus {
  isBeta: boolean;
  cohorts: {
    id: string;
    name: string;
    accessEndsAt: string;
    startsAt: string;
    endsAt: string | null;
  }[];
}

export interface BetaSurveyQuestion {
  label: string;
  options: string[];
}

export interface BetaSurvey {
  id: string;
  title: string;
  description: string | null;
  questions: BetaSurveyQuestion[];
  closesAt: string | null;
  answered: boolean;
}

export type BetaFeedbackKind = "idea" | "bug" | "other";

export const fetchBetaStatus = () => apiClient.get<BetaStatus>("/beta/status");

export const submitBetaFeedback = (body: { kind: BetaFeedbackKind; message: string }) =>
  apiClient.post<{ id: string; kind: string; message: string; createdAt: string }>(
    "/beta/feedback",
    body,
  );

export const fetchBetaSurveys = () => apiClient.get<BetaSurvey[]>("/beta/surveys");

export const respondToBetaSurvey = (id: string, answers: string[]) =>
  apiClient.post<{ id: string; surveyId: string; createdAt: string }>(
    `/beta/surveys/${id}/responses`,
    { answers },
  );
