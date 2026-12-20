import { database } from "../src/server/db";
import { nutrients } from "../src/server/db/schema";
async function main() {
  await database()
    .insert(nutrients)
    .values([
      { id: 1003, name: "Protein", unit: "G" },
      { id: 1079, name: "Fiber, total dietary", unit: "G" },
    ])
    .onConflictDoNothing();
  console.log("Nutrient definitions seeded");
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
