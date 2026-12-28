CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"actor_email" text NOT NULL,
	"details_json" text DEFAULT '{}' NOT NULL,
	"created_at_ms" bigint NOT NULL
);
