CREATE TABLE "color_label_history" (
	"id" text PRIMARY KEY NOT NULL,
	"color_id" text NOT NULL,
	"locale" text NOT NULL,
	"label" text NOT NULL,
	"status" text NOT NULL,
	"actor_email" text NOT NULL,
	"created_at_ms" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "color_labels" (
	"color_id" text NOT NULL,
	"locale" text NOT NULL,
	"label" text NOT NULL,
	"status" text DEFAULT 'proposee' NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at_ms" bigint NOT NULL,
	CONSTRAINT "color_labels_color_id_locale_pk" PRIMARY KEY("color_id","locale")
);
--> statement-breakpoint
CREATE TABLE "colors" (
	"id" text PRIMARY KEY NOT NULL,
	"hex" text NOT NULL,
	"created_at_ms" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sav_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"request_id" text NOT NULL,
	"author_role" text NOT NULL,
	"body" text NOT NULL,
	"created_at_ms" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sav_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"sav_number" text NOT NULL,
	"tracking_code_hash" text NOT NULL,
	"subject" text NOT NULL,
	"order_number" text,
	"email" text,
	"status" text DEFAULT 'ouverte' NOT NULL,
	"created_at_ms" bigint NOT NULL,
	"updated_at_ms" bigint NOT NULL,
	CONSTRAINT "sav_requests_sav_number_unique" UNIQUE("sav_number")
);
--> statement-breakpoint
ALTER TABLE "color_label_history" ADD CONSTRAINT "color_label_history_color_id_colors_id_fk" FOREIGN KEY ("color_id") REFERENCES "public"."colors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "color_labels" ADD CONSTRAINT "color_labels_color_id_colors_id_fk" FOREIGN KEY ("color_id") REFERENCES "public"."colors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sav_messages" ADD CONSTRAINT "sav_messages_request_id_sav_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."sav_requests"("id") ON DELETE cascade ON UPDATE no action;