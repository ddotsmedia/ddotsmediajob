-- Professional network, PR 1. Additive only: three columns on jobseeker_profiles, all defaulted, nobody is listed until they opt in.
ALTER TABLE "jobseeker_profiles" ADD COLUMN IF NOT EXISTS "network_opt_in" boolean DEFAULT false NOT NULL;
ALTER TABLE "jobseeker_profiles" ADD COLUMN IF NOT EXISTS "available_for" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "jobseeker_profiles" ADD COLUMN IF NOT EXISTS "is_hiring" boolean DEFAULT false NOT NULL;
CREATE INDEX IF NOT EXISTS "jobseeker_network_idx" ON "jobseeker_profiles" ("network_opt_in");
