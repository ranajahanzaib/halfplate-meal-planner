import { parse } from "csv-parse";
import { createReadStream } from "node:fs";
import { join } from "node:path";
async function main() {
  const dir = process.argv[2];
  if (!dir)
    throw new Error("Usage: pnpm data:validate <extracted-csv-directory>");
  async function* rows(name: string): AsyncGenerator<Record<string, string>> {
    for await (const row of createReadStream(join(dir, name)).pipe(
      parse({ columns: true, bom: true, skip_empty_lines: true }),
    ))
      yield row;
  }
  const ids = new Set<number>();
  let foods = 0,
    nutrients = 0,
    portions = 0,
    values = 0;
  for await (const r of rows("food.csv")) {
    const id = Number(r.fdc_id);
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      (!r.description &&
        [
          "foundation_food",
          "sr_legacy_food",
          "survey_fndds_food",
          "branded_food",
        ].includes(r.data_type)) ||
      ids.has(id)
    )
      throw new Error("Invalid or duplicate food " + r.fdc_id);
    ids.add(id);
    foods++;
  }
  for await (const r of rows("nutrient.csv")) {
    if (!Number.isSafeInteger(Number(r.id)) || !r.unit_name)
      throw new Error("Invalid nutrient");
    nutrients++;
  }
  for await (const r of rows("food_nutrient.csv")) {
    if (!ids.has(Number(r.fdc_id))) throw new Error("Unknown food " + r.fdc_id);
    if (["1003", "1079"].includes(r.nutrient_id) && r.amount !== "") {
      if (!Number.isFinite(Number(r.amount)) || Number(r.amount) < 0)
        throw new Error("Invalid nutrient amount");
      values++;
    }
  }
  for await (const r of rows("food_portion.csv"))
    if (ids.has(Number(r.fdc_id)) && Number(r.gram_weight) > 0) portions++;
  console.log(
    JSON.stringify(
      {
        foods,
        nutrients,
        proteinAndFibreValues: values,
        weightConversions: portions,
      },
      null,
      2,
    ),
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
