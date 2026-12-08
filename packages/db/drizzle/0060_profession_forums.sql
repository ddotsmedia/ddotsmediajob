-- Profession hubs + forums. Additive only: new nullable columns / defaults and one new table.
ALTER TABLE "community_qa" ADD COLUMN IF NOT EXISTS "profession_slug" varchar(40);--> statement-breakpoint
ALTER TABLE "community_qa" ADD COLUMN IF NOT EXISTS "topic" varchar(30);--> statement-breakpoint
ALTER TABLE "community_qa" ADD COLUMN IF NOT EXISTS "details" text;--> statement-breakpoint
ALTER TABLE "community_qa" ADD COLUMN IF NOT EXISTS "accepted_answer_id" uuid;--> statement-breakpoint
ALTER TABLE "community_qa" ADD COLUMN IF NOT EXISTS "report_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "qa_profession_idx" ON "community_qa" USING btree ("profession_slug","created_at");--> statement-breakpoint
ALTER TABLE "community_qa_answers" ADD COLUMN IF NOT EXISTS "report_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "community_qa_answers" ADD COLUMN IF NOT EXISTS "is_hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "community_qa_reactions" (
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "target_id" uuid NOT NULL,
  "kind" varchar(10) NOT NULL,
  "reason" varchar(40),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "community_qa_reactions_user_id_target_id_kind_pk" PRIMARY KEY("user_id","target_id","kind")
);
