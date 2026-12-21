UPDATE "organization"
SET "landingpage" = jsonb_set(
  jsonb_set(
    jsonb_set(
      "landingpage",
      '{hero,videoUrl}',
      to_jsonb('/landing/east-river/hero-november-14-incubator-saturday.mp4'::text),
      true
    ),
    '{hero,videoPoster}',
    to_jsonb('/landing/east-river/hero-poster.jpg'::text),
    true
  ),
  '{hero,photos}',
  $photos$[
    {"src":"/landing/east-river/photo-july-23-3872.jpg","alt":"Fellows and panelists sit at long tables during a panel session beneath a screen that reads States for Tech Careers."},
    {"src":"/landing/east-river/photo-august-8-3950.jpg","alt":"A mentor leans over to help a fellow working on a laptop."},
    {"src":"/landing/east-river/photo-august-13-3991.jpg","alt":"A fellow sits at a desk with a laptop, listening during an East River session."},
    {"src":"/landing/east-river/photo-august-13-4028.jpg","alt":"A fellow speaks into a microphone while others listen at the table."}
  ]$photos$::jsonb,
  true
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND coalesce("landingpage"->>'theme', '') = 'sankofa'
AND "landingpage" ? 'hero'
AND coalesce("landingpage"#>>'{hero,videoUrl}', '') = ''
AND (
  "landingpage"#>'{hero,photos}' IS NULL
  OR "landingpage"#>'{hero,photos}' = '[]'::jsonb
);
