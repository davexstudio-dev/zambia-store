import { bigint, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

export const blogPosts = pgTable(
  "blog_posts",
  {
    slug: text("slug").notNull(),
    locale: text("locale").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    body: text("body").notNull(),
    publishedAt: text("published_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.slug, table.locale] })],
).enableRLS()

/** Posts prepared for social networks. Publication is simulated: nothing is ever sent. */
export const socialPosts = pgTable("social_posts", {
  id: text("id").primaryKey(),
  message: text("message").notNull(),
  productSlug: text("product_slug"),
  status: text("status").notNull(),
  scheduledAtMs: bigint("scheduled_at_ms", { mode: "number" }).notNull(),
  publishedAtMs: bigint("published_at_ms", { mode: "number" }),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
}).enableRLS()
