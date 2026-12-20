import { apiClient } from "@/lib/apiClient";

export interface Plan {
  code: string;
  name: string;
  pricePaise: number;
  currency: string;
  months: number | null;
}
export interface WaitlistEntry {
  joinedAt: string;
  plan: { code: string; name: string };
}

export const fetchPlans = () => apiClient.get<Plan[]>("/waitlist/plans");
export const fetchMyEntry = () => apiClient.get<WaitlistEntry | null>("/waitlist/me");
export const joinAsGuest = (body: { email: string; planCode: string; adultDeclared: boolean }) =>
  apiClient.post<null>("/waitlist", body);
export const joinAsUser = (planCode: string) =>
  apiClient.post<WaitlistEntry>("/waitlist/me", { planCode });
export const leaveAsUser = () => apiClient.delete<null>("/waitlist/me");
export const leaveWithToken = (token: string) => apiClient.post<null>("/waitlist/leave", { token });
