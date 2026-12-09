import { describe, expect, it } from "vitest";
import { matchingAllergens } from "./allergyStore";

describe("matchingAllergens", () => {
  it("returns only the user's allergens", () => {
    expect(matchingAllergens(["MILK", "EGGS"], ["EGGS", "FISH"])).toEqual(["EGGS"]);
    expect(matchingAllergens(["MILK"], [])).toEqual([]);
  });

  it("treats wheat and gluten as the same warning", () => {
    expect(matchingAllergens(["WHEAT"], ["GLUTEN"])).toEqual(["WHEAT"]);
    expect(matchingAllergens(["GLUTEN"], ["WHEAT"])).toEqual(["GLUTEN"]);
  });
});
