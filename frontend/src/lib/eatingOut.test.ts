import { describe, expect, it } from "vitest";
import { DISHES, scaleDish, searchDishes } from "./eatingOut";

describe("eating out", () => {
  it("finds dishes by English or German name", () => {
    expect(searchDishes("pommes", "ALL").map((dish) => dish.key)).toContain("fries");
    expect(searchDishes("sushi", "ASIAN")).toHaveLength(2);
    expect(searchDishes("", "DRINKS").every((dish) => dish.category === "DRINKS")).toBe(true);
  });

  it("scales values for small and large portions", () => {
    const pizza = DISHES.find((dish) => dish.key === "pizza")!;
    expect(scaleDish(pizza, 0.75).kcal).toBe(638);
    expect(scaleDish(pizza, 1.3).protein).toBe(45.5);
  });

  it("has plausible energy: macros roughly add up to the calories", () => {
    for (const dish of DISHES) {
      const fromMacros = dish.protein * 4 + dish.carbs * 4 + dish.fat * 9;
      const alcohol = dish.key === "beer" ? 120 : 0;
      expect(Math.abs(fromMacros + alcohol - dish.kcal) / dish.kcal).toBeLessThan(0.2);
    }
  });
});
