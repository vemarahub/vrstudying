-- Stickers a child has earned. child_id takes the same type as child_profile.id (filled in by scripts/migrate.mjs).
CREATE TABLE IF NOT EXISTS sticker (
  child_id    {{child_id_type}} NOT NULL REFERENCES child_profile(id) ON DELETE CASCADE,
  sticker_key text NOT NULL,
  earned_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (child_id, sticker_key)
);
