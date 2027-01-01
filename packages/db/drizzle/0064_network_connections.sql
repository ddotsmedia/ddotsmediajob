-- Professional network, PR 2. Additive only: two new tables and one disabled feature flag.
CREATE TABLE IF NOT EXISTS "network_connections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "requester_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "addressee_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "status" varchar(12) DEFAULT 'pending' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "responded_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_conn_pair_idx" ON "network_connections" ("requester_id", "addressee_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_conn_addressee_idx" ON "network_connections" ("addressee_id", "status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "network_saved" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "saved_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_saved_pair_idx" ON "network_saved" ("user_id", "saved_user_id");
--> statement-breakpoint
INSERT INTO "feature_flags" ("key", "name", "description", "enabled", "rollout_percent")
VALUES ('network', 'Professional Network', 'Member directory, connections and saved members at /network', false, 0)
ON CONFLICT ("key") DO NOTHING;
