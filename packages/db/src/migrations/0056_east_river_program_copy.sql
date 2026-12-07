UPDATE "organization"
SET "landingpage" = jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set("landingpage",
  '{hero,subheading}', to_jsonb($qq$The East River Entrepreneur Fellowship is an 11-month fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. We meet one Saturday a month at The Manifest Station.$qq$::text), true),
  '{hero,stats}', $stats$[{"label":"Portfolio goal","value":"$10,000"},{"label":"Length","value":"11-month"},{"label":"Sessions","value":"One Saturday a month"},{"label":"Where","value":"The Manifest Station"}]$stats$::jsonb, true),
  '{callout,heading}', to_jsonb($qq$Why the East River Entrepreneur Fellowship$qq$::text), true),
  '{callout,description}', to_jsonb($qq$The East River Entrepreneur Fellowship is for young people in Ward 7. Fellows build businesses that serve their community and learn the money skills that make them last. They earn industry certifications along the way.$qq$::text), true),
  '{highlights,description}', to_jsonb($qq$An 11-month path from an idea to a business with staying power. We meet one Saturday a month at The Manifest Station.$qq$::text), true),
  '{highlights,items}', '[]'::jsonb, true),
  '{links,description}', to_jsonb($qq$After the 11-month fellowship, every fellow walks out with four things.$qq$::text), true),
  '{links,cards,2,description}', to_jsonb($qq$An investment portfolio you work toward across the 11-month fellowship.$qq$::text), true),
  '{audiences,apply,blurb}', to_jsonb($qq$For ages 16 to 24. An 11-month fellowship, one Saturday a month at The Manifest Station.$qq$::text), true)
WHERE "id" = $qq$2ef33d04-7131-47e4-a493-25729c2849aa$qq$ OR "siteName" = 'sankofa-futures';
--> statement-breakpoint
UPDATE "application_form"
SET
  "title" = $qq$East River Entrepreneur Fellowship Application, Cohort 2$qq$,
  "description" = $qq$Draft for review. Cohort 2 application to the East River Entrepreneur Fellowship for young people ages 16 to 24 who live in Ward 7 and can commit to the full 11-month fellowship. Some option lists are incomplete and marked for admin review.$qq$,
  "consent_statement" = $qq$I am this applicant's parent or guardian. I consent to them applying to the East River Entrepreneur Fellowship and to East River contacting me about this application. The information I provided is accurate.$qq$
WHERE "id" = $qq$c0e2f001-0000-4000-8000-000000000001$qq$;
--> statement-breakpoint
UPDATE "application_form"
SET
  "title" = $qq$East River Entrepreneur Fellowship Mentor Application$qq$,
  "description" = $qq$Draft for review. A starter mentor application for the East River Entrepreneur Fellowship. Marcus can edit it before it opens.$qq$,
  "consent_statement" = $qq$I am this applicant's parent or guardian. I consent to them applying to the East River Entrepreneur Fellowship and to East River contacting me about this application. The information I provided is accurate.$qq$
WHERE "id" = $qq$c0e2f001-0000-4000-8000-000000000002$qq$;
--> statement-breakpoint
UPDATE "application_question"
SET "label" = CASE "id"
  WHEN $qq$c0e2f101-0000-4000-8000-000000000004$qq$ THEN $qq$Are you able to commit to the full 11-month fellowship if selected?$qq$
  WHEN $qq$c0e2f101-0000-4000-8000-000000000035$qq$ THEN $qq$What makes you a strong fit for the full 11-month fellowship focused on learning, growth, and follow through?$qq$
  WHEN $qq$c0e2f101-0000-4000-8000-000000000037$qq$ THEN $qq$Is there anything that could make it difficult to fully participate for the full 11-month fellowship?$qq$
END
WHERE "id" IN (
  $qq$c0e2f101-0000-4000-8000-000000000004$qq$,
  $qq$c0e2f101-0000-4000-8000-000000000035$qq$,
  $qq$c0e2f101-0000-4000-8000-000000000037$qq$
);
