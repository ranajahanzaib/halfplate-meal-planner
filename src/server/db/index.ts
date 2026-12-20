import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
let db: ReturnType<typeof createDatabase> | undefined;
function createDatabase() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  return drizzle(postgres(process.env.DATABASE_URL, { max: 10 }), { schema });
}
export function database() {
  return (db ??= createDatabase());
}
