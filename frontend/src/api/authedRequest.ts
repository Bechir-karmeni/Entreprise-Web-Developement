import { authApi } from "./authApi";
import { ApiError, request } from "./http";

let refreshing: Promise<unknown> | null = null;

/** Asks for new cookies once, even when several requests fail with 401 at the same time. */
export function refreshSession(): Promise<unknown> {
  if (!refreshing) {
    refreshing = authApi.refresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

/**
 * Calls a protected endpoint. The access cookie is sent automatically.
 * If it has expired (401), the refresh cookie is used once and the request is retried.
 */
export async function authedRequest<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  try {
    return await request<T>(path, options);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) {
      throw error;
    }
    try {
      await refreshSession();
    } catch {
      throw new ApiError(401, "Please log in again.");
    }
    return request<T>(path, options);
  }
}
