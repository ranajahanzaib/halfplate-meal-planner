# HalfPlate

![HalfPlate dashboard with meal cards and workspace summaries](docs/screenshots/overview.png)

A portion-first meal planning workspace for groceries, recipes, pantry inventory and leftovers. The interface includes a browser-local demonstration workspace with illustrative recipes and nutrient values. It does not provide medical or weight-loss advice.

## Explore the workspace

Plan meals by date and portion, browse recipes, generate grocery lists, and track pantry items and leftovers. Changes in the demo are stored in your browser.

| Meal planner                                                                  | Portion explorer                                                                  |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [![Meal planner](docs/screenshots/planner.png)](docs/screenshots/planner.png) | [![Portion explorer](docs/screenshots/portion.png)](docs/screenshots/portion.png) |

The [recipe library](docs/screenshots/recipes.png) includes ingredient-based nutrition estimates and supports creating recipes.

## Run locally

Install Node.js 22 or newer and pnpm. Then run

```sh
pnpm install
pnpm dev --webpack
```

Open http://localhost:3000. If that port is occupied, use `pnpm dev --webpack --port 3001`. Demo edits persist in the current browser's local storage.

## PostgreSQL and USDA

```sh
cp .env.example .env
docker compose up -d
pnpm db:migrate
pnpm db:seed
```

Set a unique random BETTER_AUTH_SECRET before using authentication. Export DATABASE_URL to your shell when running scripts, or use Node's environment-file support:

```sh
node --env-file=.env --import tsx scripts/import.ts /path/to/extracted/usda-csv release-identifier
```

Download CSV files from [FoodData Central](https://fdc.nal.usda.gov/download-datasets/). The importer expects food.csv, nutrient.csv and food_nutrient.csv in the extracted directory. It streams records in batches and upserts by FDC ID and nutrient. Import each release under a distinct identifier. The food explorer queries the configured database. See the [USDA API guide](https://fdc.nal.usda.gov/api-guide/) for source information. Imported nutrient amounts are stored with a 100 g reference. Missing values remain unknown.

The browser demo and database-backed food search are separate. The demo does not require an account. Authentication endpoints require PostgreSQL and the authentication environment variables.

## Verification

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build --webpack
pnpm start
```

Generate schema migrations with `pnpm exec drizzle-kit generate` and apply with `pnpm db:migrate`.

## Database backups

Use PostgreSQL tools against the intended database and store backups securely.

```sh
pg_dump --format=custom "$DATABASE_URL" > halfplate.dump
pg_restore --dbname="$RESTORE_DATABASE_URL" --no-owner halfplate.dump
```

Restore into a separate database and verify the result before switching traffic.

## Sources

Food data is attributed to USDA FoodData Central. Food photography is sourced from Unsplash under the [Unsplash License](https://unsplash.com/license). Image sources are listed below. Demo nutrient values are illustrative. Food allergies and storage dates require independent verification.

## Interface stack and browser tests

The interface uses Tailwind CSS and local shadcn/ui-style components configured through `components.json`. Motion handles dialog transitions with reduced-motion support, and Recharts renders the planning summary.

After building, run browser tests with

```sh
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

The tests cover desktop and mobile layouts and use axe-core for accessibility checks.

## Photo sources

- [Yogurt](https://images.unsplash.com/photo-1488477181946-6428a0291777)
- [Bowl](https://images.unsplash.com/photo-1546069901-ba9599a7e63c)
- [Salmon](https://images.unsplash.com/photo-1467003909585-2f8a72700288)
- [Hero](https://images.unsplash.com/photo-1512621776951-a57141f2eefd)

## License & Custom Work

[![Hire me](https://img.shields.io/badge/Open%20to%20work-work%40withrana.com-brightgreen)](mailto:work@withrana.com) [![LinkedIn](https://img.shields.io/badge/LinkedIn-workwithrana-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/workwithrana)
[![Upwork](https://img.shields.io/badge/Upwork-Hire%20Me-14A800?style=flat&logo=upwork&logoColor=white)](https://www.upwork.com/freelancers/~01bbcf6edb91a8df5f)
[![Contra](https://img.shields.io/badge/Contra-Hire%20Me-000000?style=flat)](https://contra.com/ranajahanzaib/)

**License:** MIT, see [LICENSE](LICENSE). Free for personal, academic, and commercial use.

**Author:** Rana Jahanzaib

**Need this built for your stack?** Email me what you’re working on: work@withrana.com
