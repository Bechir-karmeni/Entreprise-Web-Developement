import { authApi } from "./authApi";
import { ApiError, request } from "./http";

/**
 * Calls a protected endpoint. The session is an httpOnly cookie, so no token is handled here.
 * If the access cookie has expired (401), the refresh cookie is used once to renew it, then the request is retried.
 * If the refresh fails too, the refresh error (401) is thrown to the caller.
 */
export async function authedRequest<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  try {
    return await request<T>(path, options);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) {
      throw error;
    }
  }
  await authApi.refresh();
  return request<T>(path, options);
}
