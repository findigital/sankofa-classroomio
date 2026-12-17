UPDATE "organization"
SET "siteName" = 'east-river'
WHERE "siteName" = 'sankofa-futures'
  AND NOT EXISTS (
    SELECT 1
    FROM "organization" AS existing
    WHERE existing."siteName" = 'east-river'
  );
