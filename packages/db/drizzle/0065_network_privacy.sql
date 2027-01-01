-- Professional network privacy: blocks and reports. Additive only.
CREATE TABLE IF NOT EXISTS "network_blocks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "blocker_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "blocked_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_blocks_pair_idx" ON "network_blocks" ("blocker_id", "blocked_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_blocks_blocked_idx" ON "network_blocks" ("blocked_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "network_reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reporter_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "reported_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "reason" varchar(20) NOT NULL,
  "details" text,
  "status" varchar(12) DEFAULT 'open' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_reports_status_idx" ON "network_reports" ("status", "created_at");
