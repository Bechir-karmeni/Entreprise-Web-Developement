import { ApiError, request } from "./http";
import type {
  AuthProviders,
  LoginInput,
  PendingVerification,
  RegisterInput,
  ResetPasswordInput,
  UserSummary,
  VerifyEmailInput,
} from "../types/auth";

/** Shown when the backend answers in the old token format: it is an older build than this frontend. */
export const OUTDATED_BACKEND_MESSAGE =
  "The backend is an older version than this website. Stop it and start the current one (with Docker: docker compose up -d --build).";

/**
 * Sign-in answers must be the signed-in user. An older backend sent { accessToken, user } and no cookies;
 * accepting that would show an empty dashboard where every request then fails, so it is rejected here.
 */
async function signedInUser(answer: Promise<UserSummary>): Promise<UserSummary> {
  const user = (await answer) as UserSummary & { accessToken?: unknown };
  if (!user || typeof user.email !== "string" || "accessToken" in user) {
    throw new ApiError(409, OUTDATED_BACKEND_MESSAGE);
  }
  return user;
}

export const authApi = {
  register: (input: RegisterInput) =>
    request<PendingVerification>("/auth/register", { method: "POST", body: input }),

  verifyEmail: (input: VerifyEmailInput) =>
    signedInUser(request<UserSummary>("/auth/verify-email", { method: "POST", body: input })),

  resendCode: (email: string) =>
    request<void>("/auth/resend-code", { method: "POST", body: { email } }),

  providers: () => request<AuthProviders>("/auth/providers"),

  /** Google sign-in, last step: the emailed sign-in code signs the user in. */
  googleVerify: (input: VerifyEmailInput) =>
    signedInUser(request<UserSummary>("/auth/google/verify", { method: "POST", body: input })),

  googleResend: (email: string) =>
    request<void>("/auth/google/resend", { method: "POST", body: { email } }),

  login: (input: LoginInput) =>
    signedInUser(request<UserSummary>("/auth/login", { method: "POST", body: input })),

  refresh: () => signedInUser(request<UserSummary>("/auth/refresh", { method: "POST" })),

  logout: () => request<void>("/auth/logout", { method: "POST" }),

  /** Emails a 6-digit code to reset the password. Same answer for every email. */
  requestPasswordReset: (email: string) =>
    request<void>("/auth/password/forgot", { method: "POST", body: { email } }),

  /** Sets the new password with the emailed code. */
  resetPassword: (input: ResetPasswordInput) =>
    request<void>("/auth/password/reset", { method: "POST", body: input }),

  me: () => signedInUser(request<UserSummary>("/users/me")),
};
