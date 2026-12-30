UPDATE "organization"
SET
  "avatar_url" = '/landing/east-river/mark.png',
  "favicon" = '/landing/east-river/favicon.ico',
  "theme" = '#0D2A68'
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
);
--> statement-breakpoint
UPDATE "organization"
SET "landingpage" = jsonb_set(
  "landingpage",
  '{footer,columns}',
  (
    SELECT COALESCE(jsonb_agg(updated_column), '[]'::jsonb)
    FROM (
      SELECT
        CASE
          WHEN jsonb_typeof(column_value -> 'links') = 'array' THEN
            jsonb_set(
              column_value,
              '{links}',
              (
                SELECT COALESCE(jsonb_agg(link_value), '[]'::jsonb)
                FROM jsonb_array_elements(column_value -> 'links') AS link_value
                WHERE COALESCE(link_value ->> 'image', '') NOT ILIKE '%erfsc%'
                  AND COALESCE(link_value ->> 'href', '') NOT ILIKE '%erfsc%'
              )
            )
          ELSE column_value
        END AS updated_column
      FROM jsonb_array_elements("landingpage" -> 'footer' -> 'columns') AS column_value
    ) AS rewritten_columns
  )
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" IS NOT NULL
AND jsonb_typeof("landingpage" -> 'footer' -> 'columns') = 'array';
