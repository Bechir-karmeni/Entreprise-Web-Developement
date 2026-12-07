import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi } from "../api/authApi";
import { refreshSession } from "../api/authedRequest";
import { ApiError } from "../api/http";
import type {
  LoginInput,
  PendingVerification,
  RegisterInput,
  UserSummary,
  VerifyEmailInput,
} from "../types/auth";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export interface AuthContextValue {
  user: UserSummary | null;
  status: AuthStatus;
  login: (input: LoginInput) => Promise<void>;
  /** Creates the account. The user is not logged in until the emailed code is confirmed. */
  register: (input: RegisterInput) => Promise<PendingVerification>;
  verifyEmail: (input: VerifyEmailInput) => Promise<void>;
  /** Finishes a Google sign-in with the emailed sign-in code. */
  verifyGoogleCode: (input: VerifyEmailInput) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const applyUser = useCallback((current: UserSummary) => {
    setUser(current);
    setStatus("authenticated");
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setStatus("anonymous");
  }, []);

  // On startup, ask the backend who is signed in. The cookies are sent automatically;
  // if the access cookie has expired, the refresh cookie is used once.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      try {
        const current = await authApi.me();
        if (!cancelled) applyUser(current);
        return;
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) {
          if (!cancelled) setStatus("anonymous");
          return;
        }
      }
      try {
        await refreshSession();
        const current = await authApi.me();
        if (!cancelled) applyUser(current);
      } catch {
        if (!cancelled) clearSession();
      }
    }

    restore();
    return () => {
      cancelled = true;
    };
  }, [applyUser, clearSession]);

  const login = useCallback(async (input: LoginInput) => {
    applyUser(await authApi.login(input));
  }, [applyUser]);

  const register = useCallback(async (input: RegisterInput) => {
    return authApi.register(input);
  }, []);

  const verifyEmail = useCallback(async (input: VerifyEmailInput) => {
    applyUser(await authApi.verifyEmail(input));
  }, [applyUser]);

  const verifyGoogleCode = useCallback(async (input: VerifyEmailInput) => {
    applyUser(await authApi.googleVerify(input));
  }, [applyUser]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, register, verifyEmail, verifyGoogleCode, logout }),
    [user, status, login, register, verifyEmail, verifyGoogleCode, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
