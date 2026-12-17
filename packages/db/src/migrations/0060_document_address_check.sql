ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "address_check_status" text;
--> statement-breakpoint
ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "extracted_address" text;
--> statement-breakpoint
ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "address_ward" text;
--> statement-breakpoint
ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "address_confidence" integer;
--> statement-breakpoint
ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "address_text_source" text;
--> statement-breakpoint
ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "address_checked_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "address_verified_by" uuid;
--> statement-breakpoint
ALTER TABLE "application_document" ADD COLUMN IF NOT EXISTS "address_verified_at" timestamp with time zone;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document"
    ADD CONSTRAINT "application_document_address_verified_by_fkey"
    FOREIGN KEY ("address_verified_by") REFERENCES "profile"("id") ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document"
    ADD CONSTRAINT "application_document_address_check_status_check"
    CHECK ("address_check_status" IS NULL OR "address_check_status" IN ('checking', 'match', 'different', 'not_ward_7', 'unreadable', 'unavailable'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document"
    ADD CONSTRAINT "application_document_address_text_source_check"
    CHECK ("address_text_source" IS NULL OR "address_text_source" IN ('pdf_text', 'ocr'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document"
    ADD CONSTRAINT "application_document_address_confidence_check"
    CHECK ("address_confidence" IS NULL OR ("address_confidence" >= 0 AND "address_confidence" <= 100));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"role":"proof_of_address"}'::jsonb
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000042';
