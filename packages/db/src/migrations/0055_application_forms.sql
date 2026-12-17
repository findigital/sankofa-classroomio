DO $$ BEGIN
  CREATE TYPE "public"."application_audience" AS ENUM('fellow', 'mentor');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."application_form_status" AS ENUM('draft', 'published');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."application_question_type" AS ENUM('short_text', 'long_text', 'single_choice', 'multi_choice', 'date', 'email', 'phone', 'file', 'yes_no', 'certification');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."application_submission_status" AS ENUM('new', 'reviewing', 'accepted', 'waitlisted', 'declined');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "application_form" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "audience" "application_audience" NOT NULL,
  "title" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "opens_at" timestamp with time zone NOT NULL,
  "closes_at" timestamp with time zone NOT NULL,
  "status" "application_form_status" DEFAULT 'draft' NOT NULL,
  "consent_statement" text NOT NULL,
  "timezone" text DEFAULT 'America/New_York' NOT NULL,
  "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  "updated_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT "application_form_window_check" CHECK ("opens_at" < "closes_at")
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_form" ADD CONSTRAINT "application_form_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_application_form_org_audience" ON "application_form" USING btree ("organization_id","audience");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "application_form_one_published" ON "application_form" USING btree ("organization_id","audience") WHERE "status" = 'published';
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "application_question" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "form_id" uuid NOT NULL,
  "position" integer NOT NULL,
  "type" "application_question_type" NOT NULL,
  "label" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "required" boolean DEFAULT false NOT NULL,
  "options" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "config" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_question" ADD CONSTRAINT "application_question_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "public"."application_form"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_application_question_form_position" ON "application_question" USING btree ("form_id","position");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "application_draft" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "form_id" uuid NOT NULL,
  "answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "consent" jsonb,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  "updated_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_draft" ADD CONSTRAINT "application_draft_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "public"."application_form"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_application_draft_form" ON "application_draft" USING btree ("form_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "application_submission" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "form_id" uuid NOT NULL,
  "organization_id" uuid NOT NULL,
  "status" "application_submission_status" DEFAULT 'new' NOT NULL,
  "applicant_name" text DEFAULT '' NOT NULL,
  "applicant_email" text DEFAULT '' NOT NULL,
  "applicant_phone" text DEFAULT '' NOT NULL,
  "applicant_date_of_birth" date,
  "applicant_age_years" integer,
  "consent_required" boolean DEFAULT false NOT NULL,
  "internal_notes" text DEFAULT '' NOT NULL,
  "submitted_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_submission" ADD CONSTRAINT "application_submission_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "public"."application_form"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_submission" ADD CONSTRAINT "application_submission_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_application_submission_form_status" ON "application_submission" USING btree ("form_id","status","submitted_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "application_answer" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "submission_id" uuid NOT NULL,
  "question_id" uuid,
  "question_label" text NOT NULL,
  "question_type" "application_question_type" NOT NULL,
  "position" integer NOT NULL,
  "value" jsonb NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_answer" ADD CONSTRAINT "application_answer_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "public"."application_submission"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_answer" ADD CONSTRAINT "application_answer_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."application_question"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_application_answer_submission" ON "application_answer" USING btree ("submission_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "application_consent" (
  "submission_id" uuid PRIMARY KEY NOT NULL,
  "guardian_name" text NOT NULL,
  "relationship" text NOT NULL,
  "email" text NOT NULL,
  "phone" text NOT NULL,
  "statement_text" text NOT NULL,
  "signature_name" text NOT NULL,
  "signed_on" date NOT NULL,
  "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_consent" ADD CONSTRAINT "application_consent_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "public"."application_submission"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "application_document" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "form_id" uuid NOT NULL,
  "question_id" uuid,
  "draft_id" uuid,
  "submission_id" uuid,
  "storage_key" text NOT NULL,
  "file_name" text NOT NULL,
  "content_type" text NOT NULL,
  "byte_size" integer NOT NULL,
  "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT "application_document_owner_check" CHECK ("draft_id" IS NOT NULL OR "submission_id" IS NOT NULL)
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document" ADD CONSTRAINT "application_document_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document" ADD CONSTRAINT "application_document_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "public"."application_form"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document" ADD CONSTRAINT "application_document_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."application_question"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document" ADD CONSTRAINT "application_document_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "public"."application_draft"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "application_document" ADD CONSTRAINT "application_document_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "public"."application_submission"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_application_document_draft" ON "application_document" USING btree ("draft_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_application_document_submission" ON "application_document" USING btree ("submission_id");
--> statement-breakpoint
INSERT INTO "organization" ("id", "name", "siteName", "theme", "settings", "landingpage")
SELECT $qq$2ef33d04-7131-47e4-a493-25729c2849aa$qq$, 'East River', 'sankofa-futures', 'blue', '{}'::jsonb, '{}'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM "organization" WHERE "id" = $qq$2ef33d04-7131-47e4-a493-25729c2849aa$qq$ OR "siteName" = 'sankofa-futures'
);
--> statement-breakpoint
UPDATE "organization"
SET
  "name" = 'East River',
  "landingpage" = CASE
    WHEN coalesce("landingpage"->>'theme', '') = 'sankofa' THEN jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set("landingpage", '{hero,subheading}', to_jsonb($qq$The East River Entrepreneur Fellowship is an 11-month fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. We meet one Saturday a month at The Manifest Station.$qq$::text), true), '{links,cards,3,description}', to_jsonb($qq$Industry credentials from partners like IBM SkillsBuild, ready to put to work in your business.$qq$::text), true), '{highlights,items,0,description}', to_jsonb($qq$Identity, foundations, and roots in Ward 7.$qq$::text), true), '{callout,heading}', to_jsonb($qq$Why the East River Entrepreneur Fellowship$qq$::text), true), '{callout,description}', to_jsonb($qq$The East River Entrepreneur Fellowship is for young people in Ward 7. Fellows build businesses that serve their community and learn the money skills that make them last. They earn industry certifications along the way.$qq$::text), true), '{callout,quote}', to_jsonb($qq$Built in Ward 7. Built to last.$qq$::text), true), '{callout,quoteAttribution}', to_jsonb($qq$$qq$::text), true), '{audiences,apply,href}', to_jsonb($qq$/apply$qq$::text), true), '{audiences,mentor,href}', to_jsonb($qq$/mentor$qq$::text), true), '{footer,columns,0,links,2,href}', to_jsonb($qq$/apply$qq$::text), true), '{footer,columns,0,links,3,href}', to_jsonb($qq$/mentor$qq$::text), true), '{footer,columns,1,description}', to_jsonb($qq$The fellowship is run by the East River Family Strengthening Collaborative (ERFSC). Our partners bring the training, the tools, and the network.$qq$::text), true), '{audiences,apply,pendingBlurb}', to_jsonb($qq$Applications aren't open yet. Check back soon.$qq$::text), true)
    WHEN "landingpage" IS NULL OR "landingpage" = '{}'::jsonb OR NOT ("landingpage" ? 'hero') THEN $east${"theme":"sankofa","hero":{"eyebrow":"Ward 7, Washington DC. Ages 16 to 24.","heading":"Build a business that lifts Ward 7.","subheading":"The East River Entrepreneur Fellowship is an 11-month fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. They earn industry certifications along the way. We meet one Saturday a month at The Manifest Station.","primaryAction":{"label":"See the path","href":"#path"},"secondaryAction":{"label":"Fellow log in","href":"/login"},"stats":[{"label":"Portfolio goal","value":"$10,000"},{"label":"Length","value":"11-month"},{"label":"Sessions","value":"One Saturday a month"},{"label":"Where","value":"The Manifest Station"}]},"navItems":[{"label":"The fellowship","href":"#about"},{"label":"The path","href":"#path"},{"label":"Partners","href":"#partners"}],"links":{"enabled":true,"heading":"What fellows leave with","description":"After the 11-month fellowship, every fellow walks out with four things.","cards":[{"icon":"rocket","title":"A real venture","description":"A business built to make a difference in Ward 7, developed with support from Builders + Backers.","href":"#path"},{"icon":"life-buoy","title":"Money skills","description":"Financial literacy that gives your venture staying power, built with EVERFI.","href":"#partners"},{"icon":"calendar","title":"A $10,000 portfolio","description":"An investment portfolio you work toward across the 11-month fellowship.","href":"#about"},{"icon":"book-open","title":"Certifications","description":"Industry credentials from partners like IBM SkillsBuild, ready to put to work in your business.","href":"#partners"}]},"highlights":{"enabled":true,"heading":"The path","description":"An 11-month path from an idea to a business with staying power. We meet one Saturday a month at The Manifest Station.","items":[]},"callout":{"enabled":true,"heading":"Why the East River Entrepreneur Fellowship","description":"The East River Entrepreneur Fellowship is for young people in Ward 7. Fellows build businesses that serve their community and learn the money skills that make them last. They earn industry certifications along the way.","quote":"Built in Ward 7. Built to last.","quoteAttribution":"","action":{"label":"Meet the partners","href":"#partners"}},"audiences":{"apply":{"enabled":true,"label":"Apply","heading":"Apply for the next cohort","blurb":"For ages 16 to 24. An 11-month fellowship, one Saturday a month at The Manifest Station.","cta":"Start your application","pendingHeading":"The next cohort opens soon","pendingBlurb":"Applications aren't open yet. Check back soon.","href":"/apply"},"mentor":{"enabled":true,"label":"Mentor","heading":"Become a mentor","blurb":"Help a fellow build their first venture. Share what you know, one Saturday at a time.","cta":"Mentor with us","pendingHeading":"Mentoring opens soon","pendingBlurb":"We're not matching mentors yet.","href":"/mentor"}},"footer":{"brand":{"tagline":"Built in Ward 7. Built to last.","copyright":"Operated by the East River Family Strengthening Collaborative.","socials":[]},"columns":[{"id":"fellowship","heading":"The fellowship","links":[{"id":"about","label":"The fellowship","href":"#about"},{"id":"path","label":"The path","href":"#path"},{"id":"apply","label":"Apply","href":"/apply"},{"id":"mentor","label":"Mentor","href":"/mentor"},{"id":"login","label":"Fellow log in","href":"/login"}]},{"id":"partners","heading":"Partners","description":"The fellowship is run by the East River Family Strengthening Collaborative (ERFSC). Our partners bring the training, the tools, and the network.","links":[{"id":"wdcep","label":"Washington DC Economic Partnership","href":"https://wdcep.com","image":"/landing/partners/wdcep.svg"},{"id":"ibm","label":"IBM SkillsBuild","href":"https://skillsbuild.org","image":"/landing/partners/ibm-skillsbuild.svg"},{"id":"everfi","label":"EVERFI","href":"https://everfi.com","image":"/landing/partners/everfi.svg"},{"id":"bplusb","label":"Builders + Backers","href":"https://www.buildersandbackers.com","image":"/landing/partners/builders-and-backers.png"},{"id":"erfsc","label":"East River Family Strengthening Collaborative","href":"https://erfsc.org","image":"/landing/partners/erfsc.png"}]}]}}$east$::jsonb
    ELSE "landingpage"
  END
WHERE "id" = $qq$2ef33d04-7131-47e4-a493-25729c2849aa$qq$ OR "siteName" = 'sankofa-futures';
--> statement-breakpoint
INSERT INTO "application_form" (
  "id", "organization_id", "audience", "title", "description", "opens_at", "closes_at", "status", "consent_statement", "timezone"
)
SELECT $qq$c0e2f001-0000-4000-8000-000000000001$qq$, o."id", 'fellow', $qq$East River Entrepreneur Fellowship Application, Cohort 2$qq$, $qq$Cohort 2 application to the East River Entrepreneur Fellowship for young people ages 16 to 24 who live in Ward 7 and can commit to the full 11-month fellowship.$qq$,
  '2026-12-18T05:00:00.000Z', '2027-01-20T04:59:59.999Z', 'draft', $qq$I am this applicant's parent or guardian. I consent to them applying to the East River Entrepreneur Fellowship and to East River contacting me about this application. The information I provided is accurate.$qq$, 'America/New_York'
FROM "organization" o
WHERE (o."id" = $qq$2ef33d04-7131-47e4-a493-25729c2849aa$qq$ OR o."siteName" = 'sankofa-futures')
  AND NOT EXISTS (SELECT 1 FROM "application_form" WHERE "id" = $qq$c0e2f001-0000-4000-8000-000000000001$qq$)
LIMIT 1;
--> statement-breakpoint
INSERT INTO "application_form" (
  "id", "organization_id", "audience", "title", "description", "opens_at", "closes_at", "status", "consent_statement", "timezone"
)
SELECT $qq$c0e2f001-0000-4000-8000-000000000002$qq$, o."id", 'mentor', $qq$East River Entrepreneur Fellowship Mentor Application$qq$, $qq$A starter mentor application for the East River Entrepreneur Fellowship.$qq$,
  '2026-12-18T05:00:00.000Z', '2027-01-20T04:59:59.999Z', 'draft', $qq$I am this applicant's parent or guardian. I consent to them applying to the East River Entrepreneur Fellowship and to East River contacting me about this application. The information I provided is accurate.$qq$, 'America/New_York'
FROM "organization" o
WHERE (o."id" = $qq$2ef33d04-7131-47e4-a493-25729c2849aa$qq$ OR o."siteName" = 'sankofa-futures')
  AND NOT EXISTS (SELECT 1 FROM "application_form" WHERE "id" = $qq$c0e2f001-0000-4000-8000-000000000002$qq$)
LIMIT 1;
--> statement-breakpoint
UPDATE "application_form"
SET "consent_statement" = $qq$I am this applicant's parent or guardian. I consent to them applying to the East River Entrepreneur Fellowship and to East River contacting me about this application. The information I provided is accurate.$qq$
WHERE "id" IN (
  $qq$c0e2f001-0000-4000-8000-000000000001$qq$,
  $qq$c0e2f001-0000-4000-8000-000000000002$qq$
);
--> statement-breakpoint
INSERT INTO "application_question" ("id", "form_id", "position", "type", "label", "description", "required", "options", "config")
VALUES
($qq$c0e2f101-0000-4000-8000-000000000001$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 4, $qq$yes_no$qq$, $qq$Are you between the ages of 16 and 24?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "eligibility"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000002$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 2, $qq$yes_no$qq$, $qq$Do you live in Ward 7?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "eligibility"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000003$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 5, $qq$yes_no$qq$, $qq$Have you graduated high school or earned a GED, or are you currently enrolled in high school or college?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "education"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000004$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 6, $qq$yes_no$qq$, $qq$Are you able to commit to the full 11-month fellowship if selected?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "commitment"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000005$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 7, $qq$short_text$qq$, $qq$Full legal name$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"role": "applicant_name", "section": "contact"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000006$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 1, $qq$date$qq$, $qq$Date of birth$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"role": "date_of_birth", "section": "eligibility"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000007$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 8, $qq$short_text$qq$, $qq$Name of the school you currently attend or last attended$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "education"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000008$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 3, $qq$long_text$qq$, $qq$Home address$qq$, $qq$Enter the full street address, including city and state. A ZIP code alone is not enough, because 20019 is split between Ward 6 and Ward 7.$qq$, true, $js$[]$js$::jsonb, $js${"role": "home_address", "section": "eligibility"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000009$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 9, $qq$email$qq$, $qq$Email$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"role": "applicant_email", "section": "contact"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000010$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 10, $qq$phone$qq$, $qq$Phone number$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"role": "applicant_phone", "section": "contact"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000011$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 11, $qq$yes_no$qq$, $qq$Do you need any accommodations to be successful in this program?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "contact"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000012$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 12, $qq$long_text$qq$, $qq$Describe the accommodations you need$qq$, $qq$Leave this blank if you answered no.$qq$, false, $js$[]$js$::jsonb, $js${"section": "contact"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000013$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 13, $qq$long_text$qq$, $qq$Why are you interested in the East River Entrepreneur Fellowship right now?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000014$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 14, $qq$long_text$qq$, $qq$How do you hope this fellowship will help you move toward your future goals?$qq$, $qq$Income, education, career direction, entrepreneurship, creativity, or personal growth.$qq$, true, $js$[]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000015$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 15, $qq$long_text$qq$, $qq$What is one skill, talent, or strength you are proud of?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000016$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 16, $qq$yes_no$qq$, $qq$Do you currently have an idea, project, or interest related to earning income or building something of your own?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000017$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 17, $qq$long_text$qq$, $qq$Describe your idea$qq$, $qq$I want to develop, design, or build something to help someone solve a problem. Leave this blank if you do not have an idea yet.$qq$, false, $js$[]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000018$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 18, $qq$multi_choice$qq$, $qq$Select up to 2 industries you are interested in$qq$, $qq$$qq$, true, $js$["Fashion, Beauty, and Personal Care", "Media, Marketing, and Content Creation", "Health and Wellness", "Social Impact / Nonprofit / Community Solutions", "Other"]$js$::jsonb, $js${"maxSelections": 2, "adminNote": "Option list is incomplete. Add the missing industries before publishing.", "section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000019$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 19, $qq$short_text$qq$, $qq$If you chose Other, name the industry$qq$, $qq$$qq$, false, $js$[]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000020$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 20, $qq$multi_choice$qq$, $qq$Have you ever done any of the following?$qq$, $qq$Select every item that applies.$qq$, false, $js$["Sold products (online, in person, or informally)", "Helped with a family, school, or community project", "Done freelance, gig, or short-term work", "Created content, art, or digital projects", "Helped promote or manage something (social media, events, small businesses, etc.)"]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000021$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 21, $qq$long_text$qq$, $qq$Describe one experience you selected and what you learned from it$qq$, $qq$Leave this blank if none of the experiences apply.$qq$, false, $js$[]$js$::jsonb, $js${"section": "idea"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000022$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 22, $qq$short_text$qq$, $qq$Reference 1, full name$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000023$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 23, $qq$short_text$qq$, $qq$Reference 1, relationship to you$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000024$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 24, $qq$email$qq$, $qq$Reference 1, email$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000025$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 25, $qq$phone$qq$, $qq$Reference 1, phone$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000026$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 26, $qq$short_text$qq$, $qq$Reference 2, full name$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000027$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 27, $qq$short_text$qq$, $qq$Reference 2, relationship to you$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000028$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 28, $qq$email$qq$, $qq$Reference 2, email$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000029$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 29, $qq$phone$qq$, $qq$Reference 2, phone$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000030$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 30, $qq$long_text$qq$, $qq$What are you most interested in learning or exploring through this fellowship, and why?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "education"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000031$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 31, $qq$long_text$qq$, $qq$When learning something new feels difficult or confusing, how do you usually respond?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "education"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000032$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 32, $qq$long_text$qq$, $qq$What is your best learning style?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "education"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000033$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 33, $qq$long_text$qq$, $qq$What is one challenge you are currently navigating in your life?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "education"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000034$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 34, $qq$long_text$qq$, $qq$How do you generally feel about asking for or receiving support?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "education"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000035$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 35, $qq$long_text$qq$, $qq$What makes you a strong fit for the full 11-month fellowship focused on learning, growth, and follow through?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "commitment"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000036$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 36, $qq$long_text$qq$, $qq$How does this level of commitment fit into your life right now?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "commitment"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000037$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 37, $qq$long_text$qq$, $qq$Is there anything that could make it difficult to fully participate for the full 11-month fellowship?$qq$, $qq$This will not negatively affect your application.$qq$, false, $js$[]$js$::jsonb, $js${"section": "commitment"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000038$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 38, $qq$long_text$qq$, $qq$How did you learn about the program?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "commitment"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000039$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 39, $qq$long_text$qq$, $qq$Who referred you?$qq$, $qq$Enter a name, an organization, or N/A.$qq$, true, $js$[]$js$::jsonb, $js${"section": "commitment"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000040$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 40, $qq$long_text$qq$, $qq$Is there anything else you would like us to know?$qq$, $qq$$qq$, false, $js$[]$js$::jsonb, $js${"section": "commitment"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000041$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 41, $qq$file$qq$, $qq$Upload a photo ID$qq$, $qq$Use this to confirm identity and age. Accepted documents: DC ID or learner permit, driver license, passport, school ID, or DC One Card or bus pass. PDF, JPEG, PNG, or WebP. 10 MB maximum.$qq$, true, $js$[]$js$::jsonb, $js${"maxBytes": 10485760, "section": "documents"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000042$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 42, $qq$file$qq$, $qq$Upload Ward 7 proof of address$qq$, $qq$The document must be dated within the last 90 days. A utility bill (including a cell phone, cable, or internet bill), lease, mortgage, school records, or government mail is accepted. It may be in a parent or guardian's name. PDF, JPEG, PNG, or WebP. 10 MB maximum.$qq$, true, $js$[]$js$::jsonb, $js${"maxBytes": 10485760, "section": "documents", "role": "proof_of_address"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000043$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 43, $qq$short_text$qq$, $qq$If the proof of address is in a parent or guardian name, enter their full name$qq$, $qq$$qq$, false, $js$[]$js$::jsonb, $js${"section": "documents"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000044$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 44, $qq$short_text$qq$, $qq$If the proof of address is in a parent or guardian name, enter their relationship to you$qq$, $qq$$qq$, false, $js$[]$js$::jsonb, $js${"section": "documents"}$js$::jsonb),
($qq$c0e2f101-0000-4000-8000-000000000045$qq$, $qq$c0e2f001-0000-4000-8000-000000000001$qq$, 45, $qq$certification$qq$, $qq$I certify that the information provided is accurate.$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "review"}$js$::jsonb)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "application_question" ("id", "form_id", "position", "type", "label", "description", "required", "options", "config")
VALUES
($qq$c0e2f201-0000-4000-8000-000000000001$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 1, $qq$short_text$qq$, $qq$Full name$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"role": "applicant_name", "section": "contact"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000002$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 2, $qq$email$qq$, $qq$Email$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"role": "applicant_email", "section": "contact"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000003$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 3, $qq$phone$qq$, $qq$Phone number$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"role": "applicant_phone", "section": "contact"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000004$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 4, $qq$short_text$qq$, $qq$Organization$qq$, $qq$$qq$, false, $js$[]$js$::jsonb, $js${"section": "expertise"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000005$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 5, $qq$long_text$qq$, $qq$What are your areas of expertise?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "expertise"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000006$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 6, $qq$long_text$qq$, $qq$What is your availability?$qq$, $qq$Include days, times, and whether you can meet on Saturdays.$qq$, true, $js$[]$js$::jsonb, $js${"section": "availability"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000007$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 7, $qq$long_text$qq$, $qq$Why do you want to mentor an East River fellow?$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "expertise"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000008$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 8, $qq$long_text$qq$, $qq$References$qq$, $qq$Share the name, relationship, email, and phone of one or two people who can speak to your work.$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb),
($qq$c0e2f201-0000-4000-8000-000000000009$qq$, $qq$c0e2f001-0000-4000-8000-000000000002$qq$, 9, $qq$certification$qq$, $qq$I understand that mentoring may require a background check.$qq$, $qq$$qq$, true, $js$[]$js$::jsonb, $js${"section": "references"}$js$::jsonb)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "organizationmember" ("organization_id", "role_id", "profile_id", "verified")
SELECT o."id", 1, p."id", false
FROM "organization" o
JOIN "profile" p ON p."email" = 'admin@test.com'
WHERE (o."id" = $qq$2ef33d04-7131-47e4-a493-25729c2849aa$qq$ OR o."siteName" = 'sankofa-futures')
  AND NOT EXISTS (
    SELECT 1 FROM "organizationmember" m
    WHERE m."organization_id" = o."id" AND m."profile_id" = p."id"
  );
