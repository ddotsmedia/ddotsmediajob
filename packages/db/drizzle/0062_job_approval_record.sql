-- Additive only: nullable approval record on jobs. No backfill.
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "approved_at" timestamp with time zone;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "approved_by" uuid REFERENCES "users"("id") ON DELETE set null;
