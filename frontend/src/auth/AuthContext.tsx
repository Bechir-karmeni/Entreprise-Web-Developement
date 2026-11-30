import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi } from "../api/authApi";
import { ApiError } from "../api/http";
import type {
  AuthResponse,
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

/** Older builds stored the tokens in localStorage under this key. Remove them so they no longer sit there. */
const LEGACY_TOKEN_KEY = "dailyTracker.session";

function removeLegacyTokens(): void {
  try {
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    // Storage can be blocked. Nothing to remove then.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  // The session cookies are set by the server; the response only says who is signed in.
  const applyResponse = useCallback((response: AuthResponse) => {
    setUser(response.user);
    setStatus("authenticated");
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setStatus("anonymous");
  }, []);

  // On startup, ask the server who is signed in (the browser sends the cookie). If the access cookie
  // has expired, use the refresh cookie once.
  useEffect(() => {
    let cancelled = false;
    removeLegacyTokens();

    async function restore() {
      try {
        const current = await authApi.me();
        if (!cancelled) {
          setUser(current);
          setStatus("authenticated");
        }
        return;
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) {
          // Backend not reachable: show the app as signed out.
          if (!cancelled) setStatus("anonymous");
          return;
        }
      }
      try {
        const refreshed = await authApi.refresh();
        if (!cancelled) applyResponse(refreshed);
      } catch {
        if (!cancelled) clearSession();
      }
    }

    restore();
    return () => {
      cancelled = true;
    };
  }, [applyResponse, clearSession]);

  const login = useCallback(async (input: LoginInput) => {
    applyResponse(await authApi.login(input));
  }, [applyResponse]);

  const register = useCallback(async (input: RegisterInput) => {
    return authApi.register(input);
  }, []);

  const verifyEmail = useCallback(async (input: VerifyEmailInput) => {
    applyResponse(await authApi.verifyEmail(input));
  }, [applyResponse]);

  const verifyGoogleCode = useCallback(async (input: VerifyEmailInput) => {
    applyResponse(await authApi.googleVerify(input));
  }, [applyResponse]);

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
