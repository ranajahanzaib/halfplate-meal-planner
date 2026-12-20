import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
const id = () => text("id").primaryKey();
const time = (name: string) => timestamp(name, { withTimezone: true });
export const user = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: time("created_at").defaultNow(),
  updatedAt: time("updated_at").defaultNow(),
});
export const session = pgTable("sessions", {
  id: id(),
  expiresAt: time("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: time("created_at").defaultNow(),
  updatedAt: time("updated_at").defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});
export const account = pgTable("accounts", {
  id: id(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: time("access_token_expires_at"),
  refreshTokenExpiresAt: time("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: time("created_at").defaultNow(),
  updatedAt: time("updated_at").defaultNow(),
});
export const verification = pgTable("verifications", {
  id: id(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: time("expires_at").notNull(),
  createdAt: time("created_at").defaultNow(),
  updatedAt: time("updated_at").defaultNow(),
});
export const preferences = pgTable("user_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  settings: jsonb("settings").notNull().default({}),
});
export const households = pgTable("households", {
  id: id(),
  name: text("name").notNull(),
});
export const members = pgTable(
  "household_members",
  {
    householdId: text("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
  },
  (t) => [uniqueIndex("member_unique").on(t.householdId, t.userId)],
);
export const sources = pgTable("food_data_sources", {
  id: id(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  version: text("version").notNull(),
});
export const imports = pgTable("dataset_imports", {
  id: id(),
  sourceId: text("source_id").references(() => sources.id),
  count: integer("count").notNull().default(0),
  createdAt: time("created_at").defaultNow(),
});
export const foodCategories = pgTable("food_categories", {
  id: id(),
  name: text("name").notNull(),
});
export const foods = pgTable(
  "foods",
  {
    id: id(),
    fdcId: integer("fdc_id").notNull().unique(),
    description: text("description").notNull(),
    type: text("type").notNull(),
    sourceId: text("source_id").references(() => sources.id),
    categoryId: text("category_id").references(() => foodCategories.id),
  },
  (t) => [index("food_description_idx").on(t.description)],
);
export const nutrients = pgTable("nutrients", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  unit: text("unit").notNull(),
});
export const foodNutrients = pgTable(
  "food_nutrients",
  {
    id: id(),
    foodId: text("food_id")
      .notNull()
      .references(() => foods.id, { onDelete: "cascade" }),
    nutrientId: integer("nutrient_id")
      .notNull()
      .references(() => nutrients.id),
    amount: doublePrecision("amount").notNull(),
    referenceGrams: doublePrecision("reference_grams").notNull(),
  },
  (t) => [uniqueIndex("food_nutrient_unique").on(t.foodId, t.nutrientId)],
);
export const portions = pgTable("food_portions", {
  id: id(),
  foodId: text("food_id")
    .notNull()
    .references(() => foods.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  grams: doublePrecision("grams").notNull(),
});
const owned = (name: string) =>
  pgTable(
    name,
    {
      id: id(),
      householdId: text("household_id")
        .notNull()
        .references(() => households.id, { onDelete: "cascade" }),
      data: jsonb("data").notNull().default({}),
      createdAt: time("created_at").defaultNow(),
    },
    (t) => [index(name + "_household_idx").on(t.householdId)],
  );
export const recipes = owned("recipes"),
  mealPlans = owned("meal_plans"),
  templates = owned("meal_plan_templates"),
  lists = owned("grocery_lists"),
  staples = owned("grocery_staples"),
  pantry = owned("pantry_items"),
  transactions = owned("pantry_transactions"),
  leftovers = owned("leftovers"),
  allocations = owned("leftover_allocations"),
  restaurants = owned("restaurants"),
  menus = owned("restaurant_menus"),
  menuItems = owned("restaurant_menu_items"),
  restaurantNutrition = owned("restaurant_nutrition"),
  favourites = owned("restaurant_favourites"),
  cards = owned("ordering_cards"),
  notifications = owned("notifications"),
  audit = owned("audit_events"),
  collections = owned("recipe_collections");
export const ingredients = pgTable("recipe_ingredients", {
  id: id(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  foodId: text("food_id").references(() => foods.id),
  grams: doublePrecision("grams").notNull(),
});
export const collectionItems = pgTable("recipe_collection_items", {
  id: id(),
  collectionId: text("collection_id")
    .notNull()
    .references(() => collections.id, { onDelete: "cascade" }),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
});
export const entries = pgTable("meal_plan_entries", {
  id: id(),
  planId: text("plan_id")
    .notNull()
    .references(() => mealPlans.id, { onDelete: "cascade" }),
  recipeId: text("recipe_id").references(() => recipes.id),
  date: text("date").notNull(),
  grams: doublePrecision("grams").notNull(),
});
export const listItems = pgTable("grocery_list_items", {
  id: id(),
  listId: text("list_id")
    .notNull()
    .references(() => lists.id, { onDelete: "cascade" }),
  foodId: text("food_id").references(() => foods.id),
  quantity: doublePrecision("quantity").notNull(),
  unit: text("unit").notNull(),
  checked: boolean("checked").default(false),
});
