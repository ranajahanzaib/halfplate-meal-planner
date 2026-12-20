import { parse } from "csv-parse";
import { sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { join } from "node:path";
import { database } from "../src/server/db";
import {
  foodNutrients,
  foods,
  imports,
  nutrients,
  portions,
  sources,
} from "../src/server/db/schema";
// Pass an extracted USDA CSV directory and an explicit release identifier.
async function main() {
  const [dir, version] = process.argv.slice(2);
  if (!dir || !version)
    throw new Error(
      "Usage: pnpm data:import <extracted-csv-directory> <release>",
    );
  const db = database();
  const sourceId = "fdc:" + version;
  await db
    .insert(sources)
    .values({
      id: sourceId,
      name: "USDA FoodData Central",
      url: "https://fdc.nal.usda.gov/",
      version,
    })
    .onConflictDoNothing();
  async function* rows(file: string): AsyncGenerator<Record<string, string>> {
    const stream = createReadStream(join(dir, file)).pipe(
      parse({
        columns: true,
        skip_empty_lines: true,
        bom: true,
        relax_column_count: false,
      }),
    );
    for await (const row of stream) yield row;
  }
  const importedIds = new Set<number>();
  let count = 0;
  let batch: (typeof foods.$inferInsert)[] = [];
  const flush = async () => {
    if (!batch.length) return;
    await db
      .insert(foods)
      .values(batch)
      .onConflictDoUpdate({
        target: foods.fdcId,
        set: {
          description: sqlExcluded("description"),
          type: sqlExcluded("type"),
          sourceId,
        },
      });
    count += batch.length;
    batch = [];
  };
  for await (const row of rows("food.csv")) {
    if (
      ![
        "foundation_food",
        "sr_legacy_food",
        "survey_fndds_food",
        "branded_food",
      ].includes(row.data_type)
    )
      continue;
    const fdcId = Number(row.fdc_id);
    if (!Number.isSafeInteger(fdcId) || fdcId <= 0 || !row.description)
      throw new Error("Invalid food row");
    importedIds.add(fdcId);
    batch.push({
      id: "fdc:" + fdcId,
      fdcId,
      description: row.description,
      type: row.data_type,
      sourceId,
    });
    if (batch.length >= 500) await flush();
  }
  await flush();
  let nb: (typeof nutrients.$inferInsert)[] = [];
  const flushN = async () => {
    if (nb.length) {
      await db.insert(nutrients).values(nb).onConflictDoNothing();
      nb = [];
    }
  };
  for await (const row of rows("nutrient.csv")) {
    nb.push({ id: Number(row.id), name: row.name, unit: row.unit_name });
    if (nb.length >= 500) await flushN();
  }
  await flushN();
  let fb: (typeof foodNutrients.$inferInsert)[] = [];
  const flushF = async () => {
    if (fb.length) {
      await db
        .insert(foodNutrients)
        .values(fb)
        .onConflictDoUpdate({
          target: [foodNutrients.foodId, foodNutrients.nutrientId],
          set: { amount: sqlExcluded("amount") },
        });
      fb = [];
    }
  };
  for await (const row of rows("food_nutrient.csv")) {
    if (!importedIds.has(Number(row.fdc_id))) continue;
    const amount = Number(row.amount);
    if (
      !["1003", "1079"].includes(row.nutrient_id) ||
      row.amount === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    )
      continue;
    fb.push({
      id: randomUUID(),
      foodId: "fdc:" + row.fdc_id,
      nutrientId: Number(row.nutrient_id),
      amount,
      referenceGrams: 100,
    });
    if (fb.length >= 500) await flushF();
  }
  await flushF();
  let pb: (typeof portions.$inferInsert)[] = [];
  const flushP = async () => {
    if (pb.length) {
      await db
        .insert(portions)
        .values(pb)
        .onConflictDoUpdate({
          target: portions.id,
          set: {
            grams: sqlExcluded("grams"),
            description: sqlExcluded("description"),
          },
        });
      pb = [];
    }
  };
  for await (const row of rows("food_portion.csv")) {
    const grams = Number(row.gram_weight),
      amount = Number(row.amount) || 1;
    if (
      !importedIds.has(Number(row.fdc_id)) ||
      !Number.isFinite(grams) ||
      grams <= 0 ||
      amount <= 0
    )
      continue;
    pb.push({
      id: "fdc-portion:" + row.id,
      foodId: "fdc:" + row.fdc_id,
      description: [row.amount, row.portion_description, row.modifier]
        .filter(Boolean)
        .join(" "),
      grams,
    });
    if (pb.length >= 500) await flushP();
  }
  await flushP();
  await db.insert(imports).values({ id: randomUUID(), sourceId, count });
  console.log("Imported", count, "foods");
  process.exit(0);
}
function sqlExcluded(column: string) {
  return sql.raw("excluded." + column);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
