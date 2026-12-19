import { apiClient } from "@/lib/apiClient";
import type { ConsentValues, LoginValues, RegisterValues } from "./schemas";
import type { AuthUser, GoogleLoginResult, LoginResult, MfaSetup, RecoveryCodes } from "./types";

export const fetchMe = () => apiClient.get<AuthUser>("/auth/me");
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
