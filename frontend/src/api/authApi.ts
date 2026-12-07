import { request } from "./http";
import type {
  AuthProviders,
  LoginInput,
  PendingVerification,
  RegisterInput,
  ResetPasswordInput,
  UserSummary,
  VerifyEmailInput,
} from "../types/auth";

export const authApi = {
  register: (input: RegisterInput) =>
    request<PendingVerification>("/auth/register", { method: "POST", body: input }),

  verifyEmail: (input: VerifyEmailInput) =>
    request<UserSummary>("/auth/verify-email", { method: "POST", body: input }),

  resendCode: (email: string) =>
    request<void>("/auth/resend-code", { method: "POST", body: { email } }),

  providers: () => request<AuthProviders>("/auth/providers"),

  /** Google sign-in, last step: the emailed sign-in code signs the user in. */
  googleVerify: (input: VerifyEmailInput) =>
    request<UserSummary>("/auth/google/verify", { method: "POST", body: input }),

  googleResend: (email: string) =>
    request<void>("/auth/google/resend", { method: "POST", body: { email } }),

  login: (input: LoginInput) =>
    request<UserSummary>("/auth/login", { method: "POST", body: input }),

  refresh: () => request<UserSummary>("/auth/refresh", { method: "POST" }),

  logout: () => request<void>("/auth/logout", { method: "POST" }),

  /** Emails a 6-digit code to reset the password. Same answer for every email. */
  requestPasswordReset: (email: string) =>
    request<void>("/auth/password/forgot", { method: "POST", body: { email } }),

  /** Sets the new password with the emailed code. */
  resetPassword: (input: ResetPasswordInput) =>
    request<void>("/auth/password/reset", { method: "POST", body: input }),

  me: () => request<UserSummary>("/users/me"),
};
