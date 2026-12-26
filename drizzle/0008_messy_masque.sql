CREATE TABLE "survey_responses" (
	"id" text PRIMARY KEY NOT NULL,
	"occasion" text NOT NULL,
	"preferred_cut" text,
	"budget_band" text,
	"discovery_channel" text,
	"created_at_ms" bigint NOT NULL
);
