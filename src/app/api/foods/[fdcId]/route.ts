import { database } from "@/server/db";
import {
  foodNutrients,
  foods,
  nutrients,
  portions,
  sources,
} from "@/server/db/schema";
import { eq } from "drizzle-orm";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fdcId: string }> },
) {
  const id = Number((await params).fdcId);
  if (!Number.isSafeInteger(id) || id < 1)
    return Response.json({ error: "Invalid FDC ID" }, { status: 400 });
  if (!process.env.DATABASE_URL)
    return Response.json(
      { error: "Food database is not configured" },
      { status: 503 },
    );
  const db = database();
  const [food] = await db.select().from(foods).where(eq(foods.fdcId, id));
  if (!food) return Response.json({ error: "Food not found" }, { status: 404 });
  const [values, servings, source] = await Promise.all([
    db
      .select({
        amount: foodNutrients.amount,
        referenceGrams: foodNutrients.referenceGrams,
        name: nutrients.name,
        unit: nutrients.unit,
      })
      .from(foodNutrients)
      .innerJoin(nutrients, eq(foodNutrients.nutrientId, nutrients.id))
      .where(eq(foodNutrients.foodId, food.id)),
    db.select().from(portions).where(eq(portions.foodId, food.id)),
    food.sourceId
      ? db.select().from(sources).where(eq(sources.id, food.sourceId))
      : Promise.resolve([]),
  ]);
  return Response.json({
    food,
    nutrients: values,
    portions: servings,
    source: source[0] ?? null,
  });
}
