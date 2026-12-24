UPDATE "application_form"
SET "description" = replace(
  replace("description", $qq$Draft for review. $qq$, ''),
  $qq$ Some option lists are incomplete and marked for admin review.$qq$,
  ''
)
WHERE "id" = $qq$c0e2f001-0000-4000-8000-000000000001$qq$;
--> statement-breakpoint
UPDATE "application_form"
SET "description" = replace(
  replace("description", $qq$Draft for review. $qq$, ''),
  $qq$ Marcus can edit it before it opens.$qq$,
  ''
)
WHERE "id" = $qq$c0e2f001-0000-4000-8000-000000000002$qq$;
--> statement-breakpoint
UPDATE "application_question"
SET "description" = ''
WHERE "id" = $qq$c0e2f101-0000-4000-8000-000000000018$qq$
  AND "description" = $qq$Admin review: this option list is incomplete.$qq$;
--> statement-breakpoint
UPDATE "application_question"
SET "description" = ''
WHERE "id" = $qq$c0e2f101-0000-4000-8000-000000000038$qq$
  AND "description" = $qq$Admin review: the source form did not include a list of ways people hear about the program.$qq$;
--> statement-breakpoint
UPDATE "application_question"
SET "description" = ''
WHERE "id" = $qq$c0e2f101-0000-4000-8000-000000000032$qq$
  AND "description" = $qq$Admin review: the source form did not include learning style options.$qq$;
