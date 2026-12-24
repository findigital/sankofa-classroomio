ALTER TYPE "application_submission_status" ADD VALUE IF NOT EXISTS 'not_eligible';
--> statement-breakpoint
ALTER TABLE "application_submission" ADD COLUMN IF NOT EXISTS "eligibility_detail" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "application_submission" ADD COLUMN IF NOT EXISTS "guardian_permission_slip_completed" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE "application_question"
SET
  "position" = 1
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000006';
--> statement-breakpoint
UPDATE "application_question"
SET
  "position" = 2,
  "label" = 'Do you live in Ward 7?'
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000002';
--> statement-breakpoint
UPDATE "application_question"
SET
  "position" = 3,
  "description" = 'Enter the full street address, including city and state. A ZIP code alone is not enough, because 20019 is split between Ward 6 and Ward 7.',
  "config" = COALESCE("config", '{}'::jsonb) || '{"role":"home_address"}'::jsonb
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000008';
--> statement-breakpoint
UPDATE "application_question" SET "position" = 4 WHERE "id" = 'c0e2f101-0000-4000-8000-000000000001';
--> statement-breakpoint
UPDATE "application_question" SET "position" = 5 WHERE "id" = 'c0e2f101-0000-4000-8000-000000000003';
--> statement-breakpoint
UPDATE "application_question" SET "position" = 6 WHERE "id" = 'c0e2f101-0000-4000-8000-000000000004';
--> statement-breakpoint
UPDATE "application_question" SET "position" = 7 WHERE "id" = 'c0e2f101-0000-4000-8000-000000000005';
--> statement-breakpoint
UPDATE "application_question" SET "position" = 8 WHERE "id" = 'c0e2f101-0000-4000-8000-000000000007';
--> statement-breakpoint
UPDATE "application_question"
SET "description" = 'Use this to confirm identity and age. Accepted documents: DC ID or learner permit, driver license, passport, school ID, or DC One Card or bus pass. PDF, JPEG, PNG, or WebP. 10 MB maximum.'
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000041';
--> statement-breakpoint
UPDATE "application_question"
SET "description" = 'The document must be dated within the last 90 days. A utility bill (including a cell phone, cable, or internet bill), lease, mortgage, school records, or government mail is accepted. It may be in a parent or guardian''s name. PDF, JPEG, PNG, or WebP. 10 MB maximum.'
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000042';
--> statement-breakpoint
UPDATE "organization"
SET
  "name" = 'East River',
  "avatar_url" = '/landing/partners/erfsc.png'
WHERE "siteName" = 'sankofa-futures';
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = jsonb_set(
  jsonb_set(
    "landingpage",
    '{hero,videoUrl}',
    CASE
      WHEN "landingpage"#>'{hero,videoUrl}' IS NULL THEN to_jsonb(''::text)
      ELSE "landingpage"#>'{hero,videoUrl}'
    END,
    true
  ),
  '{hero,photos}',
  CASE
    WHEN "landingpage"#>'{hero,photos}' IS NULL THEN '[]'::jsonb
    ELSE "landingpage"#>'{hero,photos}'
  END,
  true
)
WHERE "siteName" = 'sankofa-futures'
  AND "landingpage" ? 'hero';
