import { auth } from "@/server/auth";
import { database } from "@/server/db";
import { preferences } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
const settings = z
  .object({
    householdSize: z.number().int().min(1).max(100).optional(),
    cuisines: z.array(z.string().max(80)).max(30).optional(),
    units: z.enum(["metric", "imperial"]).optional(),
    exclusions: z.array(z.string().max(80)).max(100).optional(),
    planningDay: z.enum(["Monday", "Sunday"]).optional(),
  })
  .strict();
async function identity(request: Request) {
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET) return null;
  return (
    (await auth().api.getSession({ headers: request.headers }))?.user.id ?? null
  );
}
export async function GET(request: Request) {
  const userId = await identity(request);
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const [row] = await database()
    .select()
    .from(preferences)
    .where(eq(preferences.userId, userId));
  return Response.json({ settings: row?.settings ?? {} });
}
export async function PATCH(request: Request) {
  const userId = await identity(request);
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = settings.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invalid preferences" }, { status: 400 });
  const [row] = await database()
    .insert(preferences)
    .values({ userId, settings: parsed.data })
    .onConflictDoUpdate({
      target: preferences.userId,
      set: { settings: parsed.data },
    })
    .returning();
  return Response.json(row);
}
