import { describe, expect, it } from "vitest";
import { PART_SIZES, decodeAvatar, encodeAvatar, randomAvatar, seedAvatar } from "./avatar";

describe("avatar", () => {
  it("round-trips through the stored text in the server's format", () => {
    const config = randomAvatar(() => 0.99);
    const text = encodeAvatar(config);
    expect(text).toMatch(/^([a-z]{1,12}=[0-9]{1,2};){0,12}$/);
    expect(text.length).toBeLessThanOrEqual(120);
    expect(decodeAvatar(text)).toEqual(config);
  });

  it("falls back to the seed avatar for missing, unknown or out-of-range parts", () => {
    const seeded = seedAvatar("anna@example.com");
    expect(decodeAvatar(null, "anna@example.com")).toEqual(seeded);
    const decoded = decodeAvatar("skin=99;hair=2;zzz=1;eyes=x;", "anna@example.com");
    expect(decoded.skin).toBe(seeded.skin);
    expect(decoded.hair).toBe(2);
    expect(decoded.eyes).toBe(seeded.eyes);
  });

  it("gives the same starting avatar for the same name and stays in range", () => {
    expect(seedAvatar("Ben")).toEqual(seedAvatar("Ben"));
    for (const name of ["a", "Ben", "Chloé", "test@example.com"]) {
      const config = seedAvatar(name);
      for (const [part, size] of Object.entries(PART_SIZES)) {
        expect(config[part as keyof typeof config]).toBeLessThan(size);
      }
    }
  });
});
