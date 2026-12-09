import { describe, expect, it } from "vitest";
import { inSeason, seasonalIngredients } from "./seasonal";

describe("seasonal produce", () => {
  it("knows asparagus in May and not in December", () => {
    expect(inSeason(5).some((item) => item.key === "asparagus")).toBe(true);
    expect(inSeason(12).some((item) => item.key === "asparagus")).toBe(false);
  });

  it("marks produce that is new this month", () => {
    expect(inSeason(4).find((item) => item.key === "asparagus")?.isNew).toBe(true);
    expect(inSeason(5).find((item) => item.key === "asparagus")?.isNew).toBe(false);
  });

  it("finds seasonal ingredients in recipes without false matches", () => {
    expect(seasonalIngredients(["Broccoli, cooked", "Rice"], 7).map((item) => item.key)).toEqual(["broccoli"]);
    expect(seasonalIngredients(["Peanut butter"], 7).map((item) => item.key)).toEqual([]);
    expect(seasonalIngredients(["Green peas, frozen"], 7).map((item) => item.key)).toContain("peas");
  });
});
