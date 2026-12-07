import { afterEach, describe, expect, it, vi } from "vitest";
import { OUTDATED_BACKEND_MESSAGE, authApi } from "./authApi";

function answer(body: unknown, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })),
  );
}

describe("authApi sign-in answers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns the user from the current backend", async () => {
    answer({ id: "1", firstName: "Ada", lastName: "L", email: "ada@example.com" });
    await expect(authApi.login({ email: "ada@example.com", password: "x" })).resolves.toMatchObject({ firstName: "Ada" });
  });

  it("rejects the old token format with a clear message", async () => {
    answer({ accessToken: "a", refreshToken: "b", tokenType: "Bearer", user: { email: "ada@example.com" } });
    await expect(authApi.login({ email: "ada@example.com", password: "x" })).rejects.toThrow(OUTDATED_BACKEND_MESSAGE);
  });
});
