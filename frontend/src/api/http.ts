/** Error returned by the backend, with the message and optional per-field errors. */
export class ApiError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string>;

  constructor(status: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

/**
 * Calls the backend under /api (proxied to http://localhost:8080 by Vite in development).
 * The login lives in httpOnly cookies that the browser sends by itself; scripts never see the tokens.
 * The X-Requested-With header is required by the backend for every change (CSRF protection).
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...rest,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "NutriDay",
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Make sure the backend is running on port 8080.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  // Vite's proxy answers with plain text (not JSON) when the backend is down.
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.message ??
        (response.status === 403
          ? "The backend refused this request (HTTP 403). Restart the backend with the latest code, then reload this page."
          : !data && response.status >= 500
            ? "The website cannot reach the backend on port 8080. Its window must show \"Started NutritionApplication\". If it stopped with an error, run check-setup.cmd and send the result."
            : `Request failed (HTTP ${response.status}). Make sure the backend is running on port 8080 and check its console.`),
      data?.errors ?? undefined,
    );
  }
  return data as T;
}
