ALTER TABLE "application_form" ADD COLUMN IF NOT EXISTS "sections" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
UPDATE "application_form"
SET "sections" = $json$[{"key":"eligibility","title":"Eligibility"},{"key":"contact","title":"Contact"},{"key":"education","title":"Background and education"},{"key":"idea","title":"Your idea"},{"key":"commitment","title":"Commitment"},{"key":"references","title":"References"},{"key":"documents","title":"Documents"},{"key":"review","title":"Review"}]$json$::jsonb
WHERE "id" = 'c0e2f001-0000-4000-8000-000000000001';
--> statement-breakpoint
UPDATE "application_form"
SET "sections" = $json$[{"key":"contact","title":"Contact"},{"key":"expertise","title":"Organization and expertise"},{"key":"availability","title":"Availability"},{"key":"references","title":"References and background check"},{"key":"review","title":"Review"}]$json$::jsonb
WHERE "id" = 'c0e2f001-0000-4000-8000-000000000002';
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"eligibility"}'::jsonb
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000001',
  'c0e2f101-0000-4000-8000-000000000002',
  'c0e2f101-0000-4000-8000-000000000006',
  'c0e2f101-0000-4000-8000-000000000008'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"contact"}'::jsonb
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000005',
  'c0e2f101-0000-4000-8000-000000000009',
  'c0e2f101-0000-4000-8000-000000000010',
  'c0e2f101-0000-4000-8000-000000000011',
  'c0e2f101-0000-4000-8000-000000000012'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"education"}'::jsonb
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000003',
  'c0e2f101-0000-4000-8000-000000000007',
  'c0e2f101-0000-4000-8000-000000000030',
  'c0e2f101-0000-4000-8000-000000000031',
  'c0e2f101-0000-4000-8000-000000000032',
  'c0e2f101-0000-4000-8000-000000000033',
  'c0e2f101-0000-4000-8000-000000000034'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"idea"}'::jsonb
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000013',
  'c0e2f101-0000-4000-8000-000000000014',
  'c0e2f101-0000-4000-8000-000000000015',
  'c0e2f101-0000-4000-8000-000000000016',
  'c0e2f101-0000-4000-8000-000000000017',
  'c0e2f101-0000-4000-8000-000000000018',
  'c0e2f101-0000-4000-8000-000000000019',
  'c0e2f101-0000-4000-8000-000000000020',
  'c0e2f101-0000-4000-8000-000000000021'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"commitment"}'::jsonb
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000004',
  'c0e2f101-0000-4000-8000-000000000035',
  'c0e2f101-0000-4000-8000-000000000036',
  'c0e2f101-0000-4000-8000-000000000037',
  'c0e2f101-0000-4000-8000-000000000038',
  'c0e2f101-0000-4000-8000-000000000039',
  'c0e2f101-0000-4000-8000-000000000040'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"references"}'::jsonb
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000022',
  'c0e2f101-0000-4000-8000-000000000023',
  'c0e2f101-0000-4000-8000-000000000024',
  'c0e2f101-0000-4000-8000-000000000025',
  'c0e2f101-0000-4000-8000-000000000026',
  'c0e2f101-0000-4000-8000-000000000027',
  'c0e2f101-0000-4000-8000-000000000028',
  'c0e2f101-0000-4000-8000-000000000029'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"documents"}'::jsonb
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000041',
  'c0e2f101-0000-4000-8000-000000000042',
  'c0e2f101-0000-4000-8000-000000000043',
  'c0e2f101-0000-4000-8000-000000000044'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"review"}'::jsonb
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000045';
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"contact"}'::jsonb
WHERE "id" IN (
  'c0e2f201-0000-4000-8000-000000000001',
  'c0e2f201-0000-4000-8000-000000000002',
  'c0e2f201-0000-4000-8000-000000000003'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"expertise"}'::jsonb
WHERE "id" IN (
  'c0e2f201-0000-4000-8000-000000000004',
  'c0e2f201-0000-4000-8000-000000000005',
  'c0e2f201-0000-4000-8000-000000000007'
);
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"availability"}'::jsonb
WHERE "id" = 'c0e2f201-0000-4000-8000-000000000006';
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"section":"references"}'::jsonb
WHERE "id" IN (
  'c0e2f201-0000-4000-8000-000000000008',
  'c0e2f201-0000-4000-8000-000000000009'
);
