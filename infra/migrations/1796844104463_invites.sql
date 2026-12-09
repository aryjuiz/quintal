-- Up Migration
-- Convites de uso único. Guarda só o hash do token: o link aparece uma vez,
-- para quem gerou, e o banco não consegue remontá-lo.
CREATE TABLE invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_by text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  canceled_at timestamptz,
  used_at timestamptz,
  used_by text REFERENCES users (id) ON DELETE SET NULL,
  CHECK (expires_at > created_at),
  CHECK (used_at IS NULL OR canceled_at IS NULL),
  CHECK (used_by IS NULL OR used_at IS NOT NULL)
);
CREATE INDEX invites_created_by_idx ON invites (created_by);
CREATE INDEX users_invited_by_idx ON users (invited_by);

-- Down Migration
DROP INDEX users_invited_by_idx;
DROP TABLE invites;
