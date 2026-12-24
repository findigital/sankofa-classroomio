UPDATE "organization"
SET "landingpage" = replace(
  replace(
    replace(
      replace(
        replace(
          replace(
            "landingpage"::text,
            'East River Entrepreneur Fellowship',
            'East River Youth Entrepreneurial Fellowship'
          ),
          'at The Manifest Station',
          'in Ward 7'
        ),
        'The Manifest Station',
        'Ward 7'
      ),
      'Manifest Station',
      'Ward 7'
    ),
    'Operated by the East River Family Strengthening Collaborative.',
    'Operated by the Washington DC Economic Partnership'
  ),
  'so East River can review',
  'so WDCEP can review'
)::jsonb
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" IS NOT NULL;
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = jsonb_set(
  "landingpage",
  '{audiences,apply,cta}',
  to_jsonb('Apply now'::text),
  true
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND coalesce("landingpage"#>>'{audiences,apply,cta}', '') IN (
  'Applications open Dec 7',
  'Start your application'
);
--> statement-breakpoint
UPDATE "application_form"
SET
  "title" = replace("title", 'East River Entrepreneur Fellowship', 'East River Youth Entrepreneurial Fellowship'),
  "description" = replace("description", 'East River Entrepreneur Fellowship', 'East River Youth Entrepreneurial Fellowship'),
  "consent_statement" = replace(
    replace("consent_statement", 'East River Entrepreneur Fellowship', 'East River Youth Entrepreneurial Fellowship'),
    'so East River can review',
    'so WDCEP can review'
  )
WHERE "title" LIKE '%East River Entrepreneur Fellowship%'
  OR "description" LIKE '%East River Entrepreneur Fellowship%'
  OR "consent_statement" LIKE '%East River Entrepreneur Fellowship%'
  OR "consent_statement" LIKE '%so East River can review%';
--> statement-breakpoint
UPDATE "application_question"
SET
  "label" = replace("label", 'East River Entrepreneur Fellowship', 'East River Youth Entrepreneurial Fellowship'),
  "description" = replace(
    replace("description", 'East River Entrepreneur Fellowship', 'East River Youth Entrepreneurial Fellowship'),
    'so East River can review',
    'so WDCEP can review'
  )
WHERE "label" LIKE '%East River Entrepreneur Fellowship%'
  OR "description" LIKE '%East River Entrepreneur Fellowship%'
  OR "description" LIKE '%so East River can review%';
--> statement-breakpoint
UPDATE "application_question"
SET "config" = COALESCE("config", '{}'::jsonb) || '{"maxSelections": 2}'::jsonb
WHERE "id" = 'c0e2f101-0000-4000-8000-000000000018'
  AND COALESCE(("config"->>'maxSelections')::int, 0) <> 2;
