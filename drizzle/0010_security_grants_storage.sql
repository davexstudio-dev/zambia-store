-- The application reaches its data only through its server (table owner). The public
-- Data API roles get no privilege at all, in addition to row level security without policies.
DO $$
DECLARE target text;
BEGIN
  FOREACH target IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = target) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', target);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', target);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', target);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', target);
    END IF;
  END LOOP;
END $$;
--> statement-breakpoint
-- Continue numbering after the rows that were numbered by counting.
SELECT setval('order_number_seq', COALESCE((SELECT max(substring(order_number FROM '[0-9]+$')::bigint) FROM orders), 0) + 1, false);
--> statement-breakpoint
SELECT setval('sav_number_seq', COALESCE((SELECT max(substring(sav_number FROM '[0-9]+$')::bigint) FROM sav_requests), 0) + 1, false);
--> statement-breakpoint
-- Private bucket for payment proofs (Supabase only). No storage.objects policy is created:
-- uploads and downloads go through short-lived URLs signed by the server.
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES ('payment-proofs', 'payment-proofs', false, 5242880,
      ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
    ON CONFLICT (id) DO UPDATE
      SET public = false,
          file_size_limit = EXCLUDED.file_size_limit,
          allowed_mime_types = EXCLUDED.allowed_mime_types;
  END IF;
END $$;
