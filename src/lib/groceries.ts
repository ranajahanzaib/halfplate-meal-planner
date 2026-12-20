import {
  recipes,
  type Entry,
  type Item,
  type Recipe,
  type Stock,
} from "./data";
import { remaining } from "./nutrition";

export function weightGrams(quantity: number, unit: string): number | null {
  if (!Number.isFinite(quantity) || quantity < 0) return null;
  switch (unit.trim().toLowerCase()) {
    case "g":
    case "gram":
    case "grams":
      return quantity;
    case "kg":
      return quantity * 1000;
    case "oz":
      return quantity * 28.349523125;
    case "lb":
      return quantity * 453.59237;
    default:
      return null;
  }
}
export type Demand = { name: string; quantity: number; unit: "g" };
export function groceryDemand(
  entries: Entry[],
  pantry: Stock[] = [],
  subtractPantry = false,
  catalog: Recipe[] = recipes,
): Demand[] {
  const demand = new Map<string, number>();
  for (const entry of entries) {
    const recipe = catalog.find((r) => r.id === entry.recipeId);
    if (!recipe || !Number.isFinite(entry.grams) || entry.grams <= 0) continue;
    for (const ingredient of recipe.components) {
      const name = ingredient.key;
      demand.set(
        name,
        (demand.get(name) ?? 0) +
          (ingredient.grams * entry.grams) / recipe.yieldGrams,
      );
    }
  }
  if (subtractPantry)
    for (const item of pantry) {
      const key = [...demand.keys()].find(
        (k) => k.toLowerCase() === item.name.trim().toLowerCase(),
      );
      const grams = weightGrams(item.quantity, item.unit);
      if (key && grams !== null)
        demand.set(key, remaining(demand.get(key) ?? 0, grams));
    }
  return [...demand]
    .filter(([, quantity]) => quantity > 0)
    .map(([name, quantity]) => ({
      name,
      quantity: Math.round(quantity * 10) / 10,
      unit: "g",
    }));
}
export function mergeGroceries(
  demand: Demand[],
  existing: Item[],
  makeId: () => string,
): Item[] {
  const generated = demand.map((d) => {
    const prior = existing.find(
      (i) => i.name.toLowerCase() === d.name.toLowerCase() && i.generated,
    );
    return {
      ...d,
      id: prior?.id ?? makeId(),
      checked: prior?.checked ?? false,
      generated: true,
    };
  });
  return [...generated, ...existing.filter((i) => !i.generated)];
}
