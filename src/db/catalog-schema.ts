import { bigint, boolean, integer, pgTable, text } from "drizzle-orm/pg-core"

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameFr: text("name_fr").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionFr: text("description_fr").notNull(),
  descriptionEn: text("description_en").notNull(),
  category: text("category").notNull(),
  basePriceFcfa: integer("base_price_fcfa").notNull(),
  isPublished: boolean("is_published").notNull().default(false),
  isDemo: boolean("is_demo").notNull().default(true),
  materialsJson: text("materials_json").notNull(),
  stylesJson: text("styles_json").notNull(),
  sizesJson: text("sizes_json").notNull(),
  allowedCombinationsJson: text("allowed_combinations_json").notNull(),
  photosJson: text("photos_json").notNull().default("{}"),
  colorIdsJson: text("color_ids_json").notNull().default("[]"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
  updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type ProductRow = typeof products.$inferSelect
