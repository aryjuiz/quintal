-- Up Migration
CREATE TABLE moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('thought', 'idea')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 10000),
  occurred_at timestamptz NOT NULL,
  occurred_tz text NOT NULL DEFAULT 'America/Sao_Paulo',
  occurred_precision text NOT NULL DEFAULT 'minute' CHECK (occurred_precision IN ('minute', 'day', 'month', 'year')),
  context_song jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX moments_author_occurred_idx ON moments (author_id, occurred_at DESC, id DESC) WHERE deleted_at IS NULL;

-- Down Migration
DROP TABLE moments;
