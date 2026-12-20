import { auth } from "@/server/auth";
import { database } from "@/server/db";
import { households, members } from "@/server/db/schema";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function userIdentity(request: Request) {
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET)
    throw new ApiError(503, "Account services are not configured");
  const session = await auth().api.getSession({ headers: request.headers });
  if (!session) throw new ApiError(401, "Sign in required");
  return session.user.id;
}
export async function householdIdentity(request: Request) {
  const userId = await userIdentity(request);
  const householdId = request.headers.get("x-household-id");
  if (!householdId)
    throw new ApiError(400, "Select a household using x-household-id");
  const [membership] = await database()
    .select()
    .from(members)
    .where(
      and(eq(members.userId, userId), eq(members.householdId, householdId)),
    );
  if (!membership) throw new ApiError(403, "Household access denied");
  return { userId, householdId };
}
export async function createHousehold(userId: string, name: string) {
  const id = randomUUID();
  await database().transaction(async (tx) => {
    await tx.insert(households).values({ id, name });
    await tx.insert(members).values({ householdId: id, userId, role: "owner" });
  });
  return { id, name };
}
export async function listHouseholds(userId: string) {
  return database()
    .select({ id: households.id, name: households.name, role: members.role })
    .from(members)
    .innerJoin(households, eq(members.householdId, households.id))
    .where(eq(members.userId, userId));
}
