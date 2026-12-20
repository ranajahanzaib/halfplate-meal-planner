import recipeData from "../data/recipes.json";
import foodData from "../data/usda-foods.json";
import { aggregate, portion } from "./nutrition";

export type FoodKey = keyof typeof foodData;
export type Ingredient = {
  key: FoodKey;
  grams: number;
  fdcId: number;
  description: string;
};
export type Recipe = {
  id: string;
  name: string;
  category: string;
  minutes: number;
  protein: number | null;
  fibre: number | null;
  image: string;
  ingredients: string[];
  components: Ingredient[];
  instructions: string;
  yieldGrams: number;
};
export const recipes: Recipe[] = recipeData.map(
  ([name, category, formula, instructions], index) => {
    const components: Ingredient[] = formula.split(" ").map((term) => {
      const [raw, weight] = term.split(":");
      const key = raw as FoodKey;
      const food = foodData[key];
      if (!food || !Number(weight))
        throw new Error("Invalid recipe ingredient: " + term);
      return {
        key,
        grams: Number(weight),
        fdcId: food.fdcId,
        description: food.description,
      };
    });
    const yieldGrams = components.reduce((sum, c) => sum + c.grams, 0);
    const nutrient = (key: "protein" | "fibre") =>
      aggregate(
        components.map((c) => portion(foodData[c.key][key], 100, c.grams)),
      );
    return {
      id: ["yogurt", "bowl", "salmon"][index] ?? "recipe-" + index,
      name,
      category,
      minutes: index < 12 ? 10 : 25,
      protein: nutrient("protein"),
      fibre: nutrient("fibre"),
      image: ["yogurt", "bowl", "salmon"][index] ?? "",
      ingredients: components.map((c) =>
        c.key.replace(/([a-z])([A-Z])/g, "$1 $2"),
      ),
      components,
      instructions,
      yieldGrams,
    };
  },
);
export type Entry = {
  id: string;
  recipeId: string;
  date: string;
  category: string;
  grams: number;
};
export type Item = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  checked: boolean;
  generated?: boolean;
};
export type Stock = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  location: string;
  date: string;
};
export type State = {
  customRecipes?: Recipe[];
  favourites?: string[];
  notes?: Record<string, string>;
  entries: Entry[];
  groceries: Item[];
  pantry: Stock[];
  leftovers: Stock[];
  theme: "dark" | "light";
  name: string;
  cuisines: string;
};
export const dateKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export function initial(): State {
  const today = dateKey(new Date());
  return {
    entries: recipes.map((r) => ({
      id: r.id,
      recipeId: r.id,
      date: today,
      category: r.category,
      grams: r.yieldGrams,
    })),
    groceries: [...new Set(recipes.flatMap((r) => r.ingredients))].map(
      (name, i) => ({
        id: String(i),
        name,
        quantity: 1,
        unit: "item",
        checked: i < 3,
      }),
    ),
    pantry: [
      {
        id: "p1",
        name: "Quinoa",
        quantity: 250,
        unit: "g",
        location: "Cupboard",
        date: today,
      },
      {
        id: "p2",
        name: "Olive oil",
        quantity: 1,
        unit: "bottle",
        location: "Cupboard",
        date: today,
      },
    ],
    leftovers: [
      {
        id: "l1",
        name: "Roasted vegetables",
        quantity: 2,
        unit: "servings",
        location: "Fridge",
        date: today,
      },
    ],
    theme: "dark",
    name: "Household",
    cuisines: "",
  };
}

export function makeRecipe(
  id: string,
  name: string,
  category: string,
  instructions: string,
  minutes: number,
  parts: { key: FoodKey; grams: number }[],
): Recipe {
  const components = parts.map((p) => ({
    ...p,
    fdcId: foodData[p.key].fdcId,
    description: foodData[p.key].description,
  }));
  const yieldGrams = components.reduce((a, c) => a + c.grams, 0);
  const nutrient = (key: "protein" | "fibre") =>
    aggregate(
      components.map((c) => portion(foodData[c.key][key], 100, c.grams)),
    );
  return {
    id,
    name,
    category,
    instructions,
    minutes,
    components,
    yieldGrams,
    protein: nutrient("protein"),
    fibre: nutrient("fibre"),
    image: "",
    ingredients: components.map((c) => c.key),
  };
}
export const foodOptions = Object.entries(foodData).map(([key, food]) => ({
  key: key as FoodKey,
  ...food,
}));
