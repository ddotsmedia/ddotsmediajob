-- Professional network feed: posts (text, job shares, reposts), likes, comments, follows. Additive only.
CREATE TABLE IF NOT EXISTS "network_posts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "author_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "body" text NOT NULL,
  "job_id" uuid REFERENCES "jobs"("id") ON DELETE set null,
  "repost_of_id" uuid REFERENCES "network_posts"("id") ON DELETE set null,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_posts_created_idx" ON "network_posts" ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_posts_author_idx" ON "network_posts" ("author_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "network_post_likes" (
  "post_id" uuid NOT NULL REFERENCES "network_posts"("id") ON DELETE cascade,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "reaction" varchar(10) DEFAULT 'like' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_post_likes_pk" ON "network_post_likes" ("post_id", "user_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "network_post_comments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "post_id" uuid NOT NULL REFERENCES "network_posts"("id") ON DELETE cascade,
  "author_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "parent_id" uuid REFERENCES "network_post_comments"("id") ON DELETE cascade,
  "body" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_post_comments_post_idx" ON "network_post_comments" ("post_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "network_follows" (
  "follower_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "followee_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_follows_pk" ON "network_follows" ("follower_id", "followee_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_follows_followee_idx" ON "network_follows" ("followee_id");
