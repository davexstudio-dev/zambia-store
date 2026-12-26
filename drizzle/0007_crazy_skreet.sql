CREATE TABLE "email_deliveries" (
	"id" text PRIMARY KEY NOT NULL,
	"event" text NOT NULL,
	"recipient_masked" text NOT NULL,
	"locale" text DEFAULT 'fr' NOT NULL,
	"order_number" text,
	"status" text DEFAULT 'en_attente' NOT NULL,
	"last_error" text,
	"created_at_ms" bigint NOT NULL,
	"updated_at_ms" bigint NOT NULL
);
