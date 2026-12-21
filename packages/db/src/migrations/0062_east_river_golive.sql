ALTER TABLE "application_consent" ADD COLUMN IF NOT EXISTS "confirmed_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "application_consent" ADD COLUMN IF NOT EXISTS "confirmed_name" text;
--> statement-breakpoint
ALTER TABLE "application_consent" ADD COLUMN IF NOT EXISTS "confirmation_token_hash" text;
--> statement-breakpoint
ALTER TABLE "application_consent" ADD COLUMN IF NOT EXISTS "confirmation_expires_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "application_consent" ADD COLUMN IF NOT EXISTS "confirmation_sent_at" timestamp with time zone;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "application_consent_confirmation_token_hash_key" ON "application_consent" ("confirmation_token_hash") WHERE "confirmation_token_hash" IS NOT NULL;
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = jsonb_set(
  jsonb_set(
    jsonb_set(
      "landingpage",
      '{footer,brand,copyright}',
      to_jsonb('Operated by the Washington DC Economic Partnership'::text),
      true
    ),
    '{audiences,apply,cta}',
    to_jsonb('Apply now'::text),
    true
  ),
  '{footer,columns}',
  COALESCE(
    (
      SELECT jsonb_agg(
        CASE
          WHEN coalesce(column_item->>'id', '') = 'partners'
            OR lower(coalesce(column_item->>'heading', '')) IN ('partner', 'partners')
          THEN jsonb_set(
            column_item,
            '{description}',
            to_jsonb('Operated by the Washington DC Economic Partnership'::text),
            true
          )
          ELSE column_item
        END
        ORDER BY ordinality
      )
      FROM jsonb_array_elements(COALESCE("landingpage"->'footer'->'columns', '[]'::jsonb))
        WITH ORDINALITY AS columns(column_item, ordinality)
    ),
    '[]'::jsonb
  ),
  true
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND coalesce("landingpage"->>'theme', '') = 'sankofa';
--> statement-breakpoint
UPDATE "application_form"
SET "opens_at" = timezone('utc'::text, now())
WHERE "id" IN (
  'c0e2f001-0000-4000-8000-000000000001',
  'c0e2f001-0000-4000-8000-000000000002'
)
AND "opens_at" > timezone('utc'::text, now())
AND "closes_at" > timezone('utc'::text, now());
--> statement-breakpoint
UPDATE "application_question"
SET "position" = "position" + 1
WHERE "form_id" = 'c0e2f001-0000-4000-8000-000000000001'
  AND "position" >= 7
  AND NOT EXISTS (
    SELECT 1
    FROM "application_question"
    WHERE "id" = 'c0e2f101-0000-4000-8000-000000000046'
  );
--> statement-breakpoint
INSERT INTO "application_question" (
  "id", "form_id", "position", "type", "label", "description", "required", "options", "config"
)
SELECT
  'c0e2f101-0000-4000-8000-000000000046',
  'c0e2f001-0000-4000-8000-000000000001',
  7,
  'yes_no',
  'Can you attend a Saturday and a Thursday every month?',
  '',
  true,
  '[]'::jsonb,
  '{"section":"commitment"}'::jsonb
WHERE EXISTS (
  SELECT 1 FROM "application_form" WHERE "id" = 'c0e2f001-0000-4000-8000-000000000001'
)
AND NOT EXISTS (
  SELECT 1 FROM "application_question" WHERE "id" = 'c0e2f101-0000-4000-8000-000000000046'
);
--> statement-breakpoint
UPDATE "application_question"
SET
  "type" = 'multi_choice',
  "options" = '["School","Friend","Social media","Info session","Community group","Other"]'::jsonb,
  "required" = true
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000038';
--> statement-breakpoint
UPDATE "application_question"
SET "position" = "position" + 1
WHERE "form_id" = 'c0e2f001-0000-4000-8000-000000000001'
  AND "position" > (
    SELECT "position"
    FROM "application_question"
    WHERE "id" = 'c0e2f101-0000-4000-8000-000000000038'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM "application_question"
    WHERE "id" = 'c0e2f101-0000-4000-8000-000000000047'
  );
--> statement-breakpoint
INSERT INTO "application_question" (
  "id", "form_id", "position", "type", "label", "description", "required", "options", "config"
)
SELECT
  'c0e2f101-0000-4000-8000-000000000047',
  'c0e2f001-0000-4000-8000-000000000001',
  (
    SELECT "position" + 1
    FROM "application_question"
    WHERE "id" = 'c0e2f101-0000-4000-8000-000000000038'
  ),
  'short_text',
  'If you chose Other, tell us how you learned about the program',
  '',
  true,
  '[]'::jsonb,
  '{"section":"commitment","showWhenQuestionId":"c0e2f101-0000-4000-8000-000000000038","showWhenChoice":"Other"}'::jsonb
WHERE EXISTS (
  SELECT 1 FROM "application_question" WHERE "id" = 'c0e2f101-0000-4000-8000-000000000038'
)
AND NOT EXISTS (
  SELECT 1 FROM "application_question" WHERE "id" = 'c0e2f101-0000-4000-8000-000000000047'
);
--> statement-breakpoint
UPDATE "application_question"
SET "required" = true
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000047';
