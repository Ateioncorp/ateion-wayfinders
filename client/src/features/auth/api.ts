import { apiClient } from "@/lib/apiClient";
import { fetchMe } from "@/lib/session";
import type { ConsentValues, LoginValues, RegisterValues } from "./schemas";
import type { AuthUser, GoogleLoginResult, LoginResult, MfaSetup, RecoveryCodes } from "./types";

export const register = (body: RegisterValues) => apiClient.post<null>("/auth/register", body);
export const verifyEmail = (token: string) => apiClient.post<null>("/auth/verify-email", { token });
export const resendVerification = (email: string) =>
  apiClient.post<null>("/auth/resend-verification", { email });
export const login = (body: LoginValues) => apiClient.post<LoginResult>("/auth/login", body);
export const loginWithGoogle = (body: { idToken: string } & Partial<ConsentValues>) =>
  apiClient.post<GoogleLoginResult>("/auth/google", body);
export const loginWithMfa = (
  body: { challengeToken: string } & ({ code: string } | { recoveryCode: string }),
) => apiClient.post<{ mfaRequired: false; user: AuthUser }>("/auth/login/mfa", body);
export const logout = () => apiClient.post<null>("/auth/logout");
export const forgotPassword = (email: string) =>
  apiClient.post<null>("/auth/forgot-password", { email });
export const resetPassword = (body: { token: string; password: string }) =>
  apiClient.post<null>("/auth/reset-password", body);
export const startMfaSetup = () => apiClient.post<MfaSetup>("/auth/mfa/setup");

// A 401 from these means a wrong code, so they cannot renew the session themselves.
// Asking for the user first renews it when needed.
export const enableMfa = async (code: string) => {
  await fetchMe();
  return apiClient.post<RecoveryCodes>("/auth/mfa/enable", { code });
};
export const regenerateRecoveryCodes = async (code: string) => {
  await fetchMe();
  return apiClient.post<RecoveryCodes>("/auth/mfa/recovery-codes", { code });
};
export const disableMfa = async (body: { code: string } | { recoveryCode: string }) => {
  await fetchMe();
  return apiClient.post<null>("/auth/mfa/disable", body);
};

export const fetchAccount = () =>
  apiClient.get<{ hasPassword: boolean; createdAt: string }>("/account");
export const updateName = (displayName: string) =>
  apiClient.patch<{ displayName: string }>("/account", { displayName });
export const exportData = () => apiClient.get<unknown>("/account/export");
export const deleteAccount = (body: { password: string } | { email: string }) =>
  apiClient.post<null>("/account/delete", body);
