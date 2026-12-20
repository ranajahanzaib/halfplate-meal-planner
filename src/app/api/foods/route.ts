import { database } from "@/server/db";
import { foods } from "@/server/db/schema";
import { ilike } from "drizzle-orm";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").slice(0, 100);
  const limit = Math.max(
    1,
    Math.min(100, Number(url.searchParams.get("limit")) || 25),
  );
  const offset = Math.max(
    0,
    Math.floor(Number(url.searchParams.get("offset")) || 0),
  );
  if (!process.env.DATABASE_URL)
    return Response.json(
      { error: "Food database is not configured" },
      { status: 503 },
    );
  const rows = await database()
    .select()
    .from(foods)
    .where(ilike(foods.description, "%" + q.replace(/[\\%_]/g, "\\\\$&") + "%"))
    .limit(Math.floor(limit))
    .offset(offset);
  return Response.json({
    items: rows,
    limit,
    offset,
    source: "USDA FoodData Central",
  });
}
