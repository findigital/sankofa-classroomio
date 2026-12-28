UPDATE "organization"
SET "landingpage" = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            "landingpage",
            '{hero,subheading}',
            to_jsonb($qq$The East River Youth Entrepreneurial Fellowship is a fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and receive guaranteed monthly income. They earn industry certifications along the way.$qq$::text),
            true
          ),
          '{hero,stats}',
          $stats$[{"label":"Ages","value":"16 to 24"},{"label":"Where","value":"Ward 7"},{"label":"Income","value":"Guaranteed monthly income"}]$stats$::jsonb,
          true
        ),
        '{highlights,description}',
        to_jsonb($qq$A path from an idea to a business with staying power.$qq$::text),
        true
      ),
      '{links,description}',
      to_jsonb($qq$Every fellow walks out with four things.$qq$::text),
      true
    ),
    '{audiences,apply,blurb}',
    to_jsonb($qq$For ages 16 to 24. A fellowship in Ward 7.$qq$::text),
    true
  ),
  '{audiences,mentor,blurb}',
  to_jsonb($qq$Help a fellow build their first venture. Share what you know.$qq$::text),
  true
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" IS NOT NULL
AND "landingpage" ? 'hero';
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = jsonb_set(
  "landingpage",
  '{links,cards}',
  COALESCE(
    (
      SELECT jsonb_agg(
        CASE
          WHEN coalesce(card->>'title', '') IN ('A $10,000 portfolio', 'Guaranteed monthly income')
            OR coalesce(card->>'description', '') ILIKE '%investment portfolio%'
            OR coalesce(card->>'description', '') ILIKE '%$10,000%'
            OR coalesce(card->>'title', '') ILIKE '%$10,000%'
          THEN jsonb_set(
            jsonb_set(card, '{title}', to_jsonb('Guaranteed monthly income'::text), true),
            '{description}',
            to_jsonb('Fellows receive guaranteed monthly income.'::text),
            true
          )
          ELSE card
        END
        ORDER BY ordinality
      )
      FROM jsonb_array_elements(COALESCE("landingpage"->'links'->'cards', '[]'::jsonb))
        WITH ORDINALITY AS cards(card, ordinality)
    ),
    '[]'::jsonb
  ),
  true
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" ? 'links';
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = jsonb_set(
  "landingpage",
  '{highlights,items}',
  COALESCE(
    (
      SELECT jsonb_agg(
        CASE
          WHEN coalesce(item->>'description', '') ILIKE '%Saturday%'
            OR coalesce(item->>'description', '') ILIKE '%$10,000%'
            OR coalesce(item->>'description', '') ILIKE '%investment portfolio%'
            OR coalesce(item->>'description', '') ILIKE '%11-month%'
            OR coalesce(item->>'description', '') ILIKE '%11 month%'
          THEN jsonb_set(
            item,
            '{description}',
            to_jsonb(
              CASE coalesce(item->>'title', '')
                WHEN 'Launch' THEN 'Fellows begin the fellowship in Ward 7 and start building a venture that serves their community.'
                WHEN 'Build' THEN 'Fellows develop the venture and learn the money skills that give it staying power.'
                WHEN 'Invest & Certify' THEN 'Fellows receive guaranteed monthly income and earn industry certifications along the way.'
                WHEN 'Pitch Day' THEN 'Fellows share the venture they built for their community in Ward 7.'
                ELSE regexp_replace(
                  regexp_replace(
                    regexp_replace(
                      item->>'description',
                      '\s*The cohort meets one Saturday a month\.?',
                      '',
                      'gi'
                    ),
                    '\$10,000 investment portfolio',
                    'guaranteed monthly income',
                    'gi'
                  ),
                  '11-month ',
                  '',
                  'gi'
                )
              END
            ),
            true
          )
          ELSE item
        END
        ORDER BY ordinality
      )
      FROM jsonb_array_elements(COALESCE("landingpage"->'highlights'->'items', '[]'::jsonb))
        WITH ORDINALITY AS items(item, ordinality)
    ),
    '[]'::jsonb
  ),
  true
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" ? 'highlights';
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = replace(
  replace(
    replace(
      replace(
        replace(
          replace(
            replace(
              replace(
                replace(
                  "landingpage"::text,
                  'an 11-month fellowship',
                  'a fellowship'
                ),
                'An 11-month fellowship',
                'A fellowship'
              ),
              'An 11-month path',
              'A path'
            ),
            'the full 11-month fellowship',
            'the fellowship'
          ),
          'the 11-month fellowship',
          'the fellowship'
        ),
        '11-month',
        ''
      ),
      'one Saturday a month',
      ''
    ),
    'One Saturday a month',
    ''
  ),
  '$10,000 investment portfolio',
  'guaranteed monthly income'
)::jsonb
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" IS NOT NULL
AND (
  "landingpage"::text ILIKE '%11-month%'
  OR "landingpage"::text ILIKE '%Saturday a month%'
  OR "landingpage"::text ILIKE '%$10,000%'
  OR "landingpage"::text ILIKE '%investment portfolio%'
);
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = replace(
  replace(
    replace(
      "landingpage"::text,
      'A $10,000 portfolio',
      'Guaranteed monthly income'
    ),
    '$10,000 portfolio goal',
    'Guaranteed monthly income'
  ),
  '$10,000',
  'guaranteed monthly income'
)::jsonb
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" IS NOT NULL
AND (
  "landingpage"::text ILIKE '%11-month%'
  OR "landingpage"::text ILIKE '%Saturday a month%'
  OR "landingpage"::text ILIKE '%$10,000%'
  OR "landingpage"::text ILIKE '%investment portfolio%'
);
--> statement-breakpoint
UPDATE "application_form"
SET "description" = $qq$Cohort 2 application to the East River Youth Entrepreneurial Fellowship for young people ages 16 to 24 who live in Ward 7 and can commit to the fellowship.$qq$
WHERE "id" = 'c0e2f001-0000-4000-8000-000000000001'
  AND (
    "description" ILIKE '%11-month%'
    OR "description" ILIKE '%11 month%'
    OR "description" ILIKE '%Saturday%'
    OR "description" ILIKE '%$10,000%'
    OR "description" ILIKE '%stipend%'
  );
--> statement-breakpoint
UPDATE "application_question"
SET "label" = CASE "id"
  WHEN 'c0e2f101-0000-4000-8000-000000000004' THEN 'Are you able to commit to the fellowship if selected?'
  WHEN 'c0e2f101-0000-4000-8000-000000000035' THEN 'What makes you a strong fit for the fellowship focused on learning, growth, and follow through?'
  WHEN 'c0e2f101-0000-4000-8000-000000000037' THEN 'Is there anything that could make it difficult to fully participate in the fellowship?'
  WHEN 'c0e2f101-0000-4000-8000-000000000046' THEN 'Are you able to attend fellowship sessions if selected?'
  ELSE "label"
END
WHERE "id" IN (
  'c0e2f101-0000-4000-8000-000000000004',
  'c0e2f101-0000-4000-8000-000000000035',
  'c0e2f101-0000-4000-8000-000000000037',
  'c0e2f101-0000-4000-8000-000000000046'
);
--> statement-breakpoint
UPDATE "application_question"
SET "description" = 'Include the days and times you can meet.'
WHERE "id" = 'c0e2f201-0000-4000-8000-000000000006'
  AND (
    "description" ILIKE '%Saturday%'
    OR "description" = 'Include days, times, and whether you can meet on Saturdays.'
  );
--> statement-breakpoint
UPDATE "application_question"
SET
  "label" = replace(replace(replace("label", 'the full 11-month fellowship', 'the fellowship'), 'the 11-month fellowship', 'the fellowship'), '11-month ', ''),
  "description" = replace(replace(replace("description", 'the full 11-month fellowship', 'the fellowship'), 'the 11-month fellowship', 'the fellowship'), '11-month ', '')
WHERE "form_id" IN (
  'c0e2f001-0000-4000-8000-000000000001',
  'c0e2f001-0000-4000-8000-000000000002'
)
AND (
  "label" ILIKE '%11-month%'
  OR "label" ILIKE '%Saturday%'
  OR "label" ILIKE '%$10,000%'
  OR "label" ILIKE '%stipend%'
  OR "description" ILIKE '%11-month%'
  OR "description" ILIKE '%Saturday%'
  OR "description" ILIKE '%$10,000%'
  OR "description" ILIKE '%stipend%'
);
