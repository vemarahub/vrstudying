-- Adults approve generated spelling, reading and vocabulary items before children see them.
CREATE TABLE IF NOT EXISTS content_review (
  item_id     text PRIMARY KEY,
  approved_at timestamptz NOT NULL DEFAULT now(),
  approved_by text
);
