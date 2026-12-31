-- Links each family to a Neon Auth user and adds invite-only registration.
-- Safe to re-run. Statements are separated by the marker line below.

ALTER TABLE family ADD COLUMN IF NOT EXISTS auth_user_id text;
--> statement-breakpoint
ALTER TABLE family ADD COLUMN IF NOT EXISTS owner_email text;
--> statement-breakpoint
ALTER TABLE family ADD COLUMN IF NOT EXISTS ui_lang text NOT NULL DEFAULT 'en';
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS family_auth_user_id_key ON family (auth_user_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS child_profile_family_id_idx ON child_profile (family_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS invite (
  code        text PRIMARY KEY,
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  used_at     timestamptz,
  used_by_email text
);
