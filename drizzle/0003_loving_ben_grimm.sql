CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_fr" text NOT NULL,
	"name_en" text NOT NULL,
	"description_fr" text NOT NULL,
	"description_en" text NOT NULL,
	"category" text NOT NULL,
	"base_price_fcfa" integer NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"is_demo" boolean DEFAULT true NOT NULL,
	"materials_json" text NOT NULL,
	"styles_json" text NOT NULL,
	"sizes_json" text NOT NULL,
	"allowed_combinations_json" text NOT NULL,
	"created_at_ms" bigint NOT NULL,
	"updated_at_ms" bigint NOT NULL,
	CONSTRAINT "products_slug_unique" UNIQUE("slug")
);
