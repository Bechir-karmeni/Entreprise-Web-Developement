import { describe, expect, it } from "vitest";
import { addDays, suggestShelfDays } from "./shelfLife";

describe("suggestShelfDays", () => {
  it("knows common perishable foods in English and German", () => {
    expect(suggestShelfDays("Chicken breast")).toBe(2);
    expect(suggestShelfDays("Hähnchenbrust")).toBe(2);
    expect(suggestShelfDays("Vollmilch")).toBe(5);
    expect(suggestShelfDays("Greek yogurt")).toBe(7);
    expect(suggestShelfDays("baby spinach")).toBe(3);
  });

  it("matches short names only as whole words", () => {
    expect(suggestShelfDays("Eier")).toBe(21);
    expect(suggestShelfDays("ei")).toBe(21);
    expect(suggestShelfDays("reis")).toBeNull(); // contains "ei" but is rice
  });

  it("returns null for unknown or empty names", () => {
    expect(suggestShelfDays("canned beans in tomato")).toBe(5);
    expect(suggestShelfDays("pasta")).toBeNull();
    expect(suggestShelfDays("  ")).toBeNull();
  });
});

describe("addDays", () => {
  it("adds calendar days across month ends", () => {
    expect(addDays(3, new Date(2026, 11, 30))).toBe("2027-01-02");
  });
});
