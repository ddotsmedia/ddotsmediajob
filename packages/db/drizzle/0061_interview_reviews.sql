-- Interview reviews. Additive only: one new table.
CREATE TABLE IF NOT EXISTS "interview_reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE cascade,
  "author_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "job_title" varchar(160) NOT NULL,
  "difficulty" integer NOT NULL,
  "experience" varchar(12) NOT NULL,
  "outcome" varchar(16) NOT NULL,
  "process" text,
  "questions" text,
  "duration_days" integer,
  "is_anonymous" boolean DEFAULT true NOT NULL,
  "is_approved" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "interview_reviews_company_idx" ON "interview_reviews" USING btree ("company_id","is_approved");
