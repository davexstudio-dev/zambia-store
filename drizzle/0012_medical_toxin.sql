CREATE TABLE "payment_settings" (
	"method" text PRIMARY KEY NOT NULL,
	"encrypted_value" text NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at_ms" bigint NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payment_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "photos_json" text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "color_ids_json" text DEFAULT '[]' NOT NULL;