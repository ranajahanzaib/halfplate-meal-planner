import { database } from "@/server/db";
import { sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  ApiError,
  createHousehold,
  householdIdentity,
  listHouseholds,
  userIdentity,
} from "./household";

const text = z.string().trim().min(1).max(200);
const quantity = z.number().finite().positive().max(1000000);
const schemas = {
  recipes: z
    .object({
      name: text,
      instructions: z.string().max(10000),
      yieldGrams: quantity,
      minutes: z.number().int().nonnegative().max(10000),
    })
    .strict(),
  "meal-plans": z.object({ name: text, weekStart: z.iso.date() }).strict(),
  pantry: z
    .object({
      name: text,
      quantity,
      unit: text,
      location: text,
      date: z.iso.date(),
      expiry: z.iso.date().optional(),
      frozen: z.boolean().optional(),
      opened: z.boolean().optional(),
    })
    .strict(),
  leftovers: z
    .object({
      name: text,
      quantity,
      unit: text,
      location: text,
      date: z.iso.date(),
      expiry: z.iso.date().optional(),
    })
    .strict(),
  restaurants: z
    .object({
      name: text,
      location: text,
      cuisine: text.optional(),
      source: z.url().optional(),
    })
    .strict(),
  "ordering-cards": z
    .object({
      restaurant: text,
      dish: text,
      notes: z.string().max(4000).optional(),
      source: z.url().optional(),
      publishedPrice: z.number().nonnegative().optional(),
      currency: z.string().length(3).optional(),
    })
    .strict(),
  "grocery-lists": z.object({ name: text }).strict(),
};
type Resource = keyof typeof schemas;
const tables: Record<Resource, string> = {
  recipes: "recipes",
  "meal-plans": "meal_plans",
  pantry: "pantry_items",
  leftovers: "leftovers",
  restaurants: "restaurants",
  "ordering-cards": "ordering_cards",
  "grocery-lists": "grocery_lists",
};
async function body(request: Request) {
  return request.json().catch(() => null);
}
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiError(400, "Invalid request");
  return result.data;
}
export async function handleWorkspace(request: Request, path: string[]) {
  const [resource, id, action] = path;
  const method = request.method;
  if (resource === "households" && path.length === 1) {
    const user = await userIdentity(request);
    if (method === "GET")
      return Response.json({ items: await listHouseholds(user) });
    if (method === "POST") {
      const input = parse(z.object({ name: text }), await body(request));
      return Response.json(await createHousehold(user, input.name), {
        status: 201,
      });
    }
    throw new ApiError(405, "Method not allowed");
  }

  if (resource === "insights" && method === "GET" && path.length === 1) {
    const { householdId } = await householdIdentity(request);
    const rows = await database()
      .execute(sql`select coalesce(p.data->>'category','Flexible') as category,count(e.id)::int as count
   from meal_plan_entries e join meal_plans p on p.id=e.plan_id
   where p.household_id=${householdId} group by 1`);
    return Response.json({ plansByCategory: rows });
  }
  if (
    resource === "grocery-lists" &&
    id === "generate" &&
    method === "POST" &&
    path.length === 2
  ) {
    const { householdId } = await householdIdentity(request);
    const input = parse(
      z.object({ planId: text, name: text }),
      await body(request),
    );
    const db = database();
    const listId = randomUUID();
    await db.transaction(async (tx) => {
      const plans = await tx.execute(
        sql`select id from meal_plans where id=${input.planId} and household_id=${householdId}`,
      );
      if (!plans.length) throw new ApiError(404, "Plan not found");
      await tx.execute(
        sql`insert into grocery_lists(id,household_id,data) values(${listId},${householdId},${JSON.stringify({ name: input.name, planId: input.planId })}::jsonb)`,
      );
      const rows =
        await tx.execute(sql`select i.food_id,sum(i.grams*e.grams/(r.data->>'yieldGrams')::double precision) as quantity
    from meal_plan_entries e join recipes r on r.id=e.recipe_id
    join recipe_ingredients i on i.recipe_id=r.id join meal_plans p on p.id=e.plan_id
    where p.id=${input.planId} and p.household_id=${householdId} and r.household_id=${householdId}
      and i.food_id is not null and (r.data->>'yieldGrams')::double precision>0 group by i.food_id`);
      for (const row of rows)
        await tx.execute(sql`insert into grocery_list_items(id,list_id,food_id,quantity,unit,checked)
    values(${randomUUID()},${listId},${row.food_id},${Number(row.quantity)},'g',false)`);
    });
    return Response.json({ id: listId }, { status: 201 });
  }
  if (
    resource === "grocery-lists" &&
    id &&
    action === "items" &&
    path.length === 4 &&
    method === "PATCH"
  ) {
    const { householdId } = await householdIdentity(request);
    const input = parse(
      z.object({ checked: z.boolean() }),
      await body(request),
    );
    const rows = await database()
      .execute(sql`update grocery_list_items i set checked=${input.checked}
   from grocery_lists l where i.id=${path[3]} and i.list_id=l.id and l.id=${id} and l.household_id=${householdId} returning i.*`);
    if (!rows.length) throw new ApiError(404, "List item not found");
    return Response.json(rows[0]);
  }
  if (
    resource === "recipes" &&
    id &&
    action === "ingredients" &&
    path.length === 3 &&
    method === "POST"
  ) {
    const { householdId } = await householdIdentity(request);
    const input = parse(
      z.object({ fdcId: z.number().int().positive(), grams: quantity }),
      await body(request),
    );
    const rows = await database()
      .execute(sql`insert into recipe_ingredients(id,recipe_id,food_id,grams)
   select ${randomUUID()},r.id,f.id,${input.grams} from recipes r cross join foods f
   where r.id=${id} and r.household_id=${householdId} and f.fdc_id=${input.fdcId} returning id`);
    if (!rows.length) throw new ApiError(404, "Recipe or food not found");
    return Response.json(rows[0], { status: 201 });
  }
  if (
    resource === "restaurants" &&
    id &&
    action === "menu" &&
    path.length === 3
  ) {
    const { householdId } = await householdIdentity(request);
    const db = database();
    const parents = await db.execute(
      sql`select id from restaurants where id=${id} and household_id=${householdId}`,
    );
    if (!parents.length) throw new ApiError(404, "Restaurant not found");
    if (method === "GET") {
      const rows = await db.execute(
        sql`select id,data from restaurant_menu_items where household_id=${householdId} and data->>'restaurantId'=${id}`,
      );
      return Response.json({ items: rows });
    }
    if (method === "POST") {
      const input = parse(
        z
          .object({
            name: text,
            kind: z.enum(["starter", "main", "shared", "other"]),
            price: z.number().nonnegative().optional(),
            currency: z.string().length(3).optional(),
            source: z.url().optional(),
            protein: quantity.optional(),
            fibre: quantity.optional(),
          })
          .strict(),
        await body(request),
      );
      if (
        (input.protein !== undefined || input.fibre !== undefined) &&
        !input.source
      )
        throw new ApiError(400, "Published nutrition requires a source");
      const newId = randomUUID();
      await db.execute(
        sql`insert into restaurant_menu_items(id,household_id,data) values(${newId},${householdId},${JSON.stringify({ ...input, restaurantId: id })}::jsonb)`,
      );
      return Response.json({ id: newId }, { status: 201 });
    }
  }
  if (!Object.hasOwn(tables, resource))
    throw new ApiError(404, "Endpoint not found");
  const key = resource as Resource;
  const { householdId } = await householdIdentity(request);
  const table = sql.identifier(tables[key]);
  const db = database();
  if (path.length === 1 && method === "GET") {
    const url = new URL(request.url);
    const limit = Math.max(
      1,
      Math.min(100, Math.floor(Number(url.searchParams.get("limit")) || 25)),
    );
    const offset = Math.max(
      0,
      Math.floor(Number(url.searchParams.get("offset")) || 0),
    );
    const search = (url.searchParams.get("q") ?? "").slice(0, 100);
    const rows =
      await db.execute(sql`select id,data,created_at from ${table} where household_id=${householdId}
    and (${search}='' or strpos(lower(data::text),lower(${search}))>0) order by created_at desc,id limit ${limit} offset ${offset}`);
    return Response.json({ items: rows, limit, offset });
  }
  if (path.length === 1 && method === "POST") {
    const data = parse<unknown>(schemas[key], await body(request));
    const newId = randomUUID();
    await db.execute(
      sql`insert into ${table}(id,household_id,data) values(${newId},${householdId},${JSON.stringify(data)}::jsonb)`,
    );
    return Response.json({ id: newId, data }, { status: 201 });
  }
  if (id && path.length === 2 && method === "PATCH") {
    if (key === "pantry" || key === "leftovers")
      throw new ApiError(
        405,
        "Use inventory transactions to change quantities",
      );
    const data = parse<unknown>(schemas[key].partial(), await body(request));
    const rows = await db.execute(
      sql`update ${table} set data=data || ${JSON.stringify(data)}::jsonb where id=${id} and household_id=${householdId} returning id,data`,
    );
    if (!rows.length) throw new ApiError(404, "Record not found");
    return Response.json(rows[0]);
  }
  if (
    id &&
    path.length === 3 &&
    method === "POST" &&
    ((key === "pantry" && action === "transactions") ||
      (key === "leftovers" && action === "allocate"))
  ) {
    const input = parse(
      z.object({
        quantity,
        direction: z.enum(["add", "use"]).default("use"),
        date: z.iso.date(),
        note: z.string().max(500).optional(),
      }),
      await body(request),
    );
    if (key === "leftovers" && input.direction !== "use")
      throw new ApiError(400, "Allocations must use available portions");
    const result = await db.transaction(async (tx) => {
      const rows = await tx.execute(
        sql`select data from ${table} where id=${id} and household_id=${householdId} for update`,
      );
      if (!rows.length) throw new ApiError(404, "Inventory item not found");
      const data = rows[0].data as { quantity: number; unit: string };
      const next =
        data.quantity +
        (input.direction === "add" ? input.quantity : -input.quantity);
      if (!Number.isFinite(next) || next < 0)
        throw new ApiError(409, "Not enough inventory");
      await tx.execute(
        sql`update ${table} set data=jsonb_set(data,'{quantity}',${JSON.stringify(next)}::jsonb) where id=${id} and household_id=${householdId}`,
      );
      const log = sql.identifier(
        key === "pantry" ? "pantry_transactions" : "leftover_allocations",
      );
      await tx.execute(
        sql`insert into ${log}(id,household_id,data) values(${randomUUID()},${householdId},${JSON.stringify({ ...input, itemId: id, unit: data.unit })}::jsonb)`,
      );
      return { ...data, quantity: next };
    });
    return Response.json({ id, data: result });
  }
  if (
    key === "meal-plans" &&
    id &&
    action === "entries" &&
    path.length === 3 &&
    method === "POST"
  ) {
    const input = parse(
      z.object({ recipeId: text, date: z.iso.date(), grams: quantity }),
      await body(request),
    );
    const entryId = randomUUID();
    const rows =
      await db.execute(sql`insert into meal_plan_entries(id,plan_id,recipe_id,date,grams)
   select ${entryId},p.id,r.id,${input.date},${input.grams} from meal_plans p join recipes r on r.id=${input.recipeId} and r.household_id=${householdId}
   where p.id=${id} and p.household_id=${householdId} returning id`);
    if (!rows.length) throw new ApiError(404, "Plan or recipe not found");
    return Response.json(rows[0], { status: 201 });
  }
  throw new ApiError(404, "Endpoint not found");
}
