import { describe, expect, it } from "vitest";
import { recipes, type Entry } from "./data";
import { groceryDemand, mergeGroceries, weightGrams } from "./groceries";
const entry: Entry = {
  id: "1",
  recipeId: "yogurt",
  date: "2026-12-19",
  category: "Breakfast",
  grams: 150,
};
describe("recipe and grocery calculations", () => {
  it("has 50 sourced recipes with valid ingredient quantities", () => {
    expect(recipes.length).toBeGreaterThanOrEqual(50);
    for (const r of recipes) {
      expect(r.yieldGrams).toBeGreaterThan(0);
      for (const c of r.components) {
        expect(c.fdcId).toBeGreaterThan(0);
        expect(c.grams).toBeGreaterThan(0);
      }
    }
  });
  it("scales and aggregates repeated recipes", () => {
    const result = groceryDemand([entry, entry]);
    expect(result.find((i) => i.name === "yogurt")?.quantity).toBe(200);
  });
  it("subtracts compatible pantry quantities without inventing volume conversions", () => {
    const result = groceryDemand(
      [entry],
      [
        {
          id: "p",
          name: "yogurt",
          quantity: 0.05,
          unit: "kg",
          location: "fridge",
          date: entry.date,
        },
      ],
      true,
    );
    expect(result.find((i) => i.name === "yogurt")?.quantity).toBe(50);
    expect(weightGrams(1, "cup")).toBeNull();
  });
  it("preserves manual items when regenerating", () => {
    const manual = {
      id: "m",
      name: "Coffee",
      quantity: 1,
      unit: "bag",
      checked: false,
    };
    expect(
      mergeGroceries(groceryDemand([entry]), [manual], () => "new"),
    ).toContainEqual(manual);
  });
});
