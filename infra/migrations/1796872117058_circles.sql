-- Up Migration
CREATE TABLE circles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- A v1 tem um círculo por pessoa; o modelo aceita vários quando este índice sair.
CREATE UNIQUE INDEX circles_one_per_owner ON circles (owner_id);

CREATE TABLE circle_members (
  circle_id uuid NOT NULL REFERENCES circles (id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (circle_id, user_id)
);
CREATE INDEX circle_members_user_idx ON circle_members (user_id);

-- Quem lê um momento além do autor. Sem nenhuma linha, ele é "Só eu".
-- Esta fase tem dois destinos (D1); "exceto" e "só com" voltam numa migração.
CREATE TABLE moment_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  moment_id uuid NOT NULL REFERENCES moments (id) ON DELETE CASCADE,
  target text NOT NULL CHECK (target IN ('circle', 'quintal')),
  circle_id uuid REFERENCES circles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT moment_grants_circle_target CHECK ((target = 'circle') = (circle_id IS NOT NULL)),
  CONSTRAINT moment_grants_one_per_target UNIQUE (moment_id, target)
);
CREATE INDEX moment_grants_circle_idx ON moment_grants (circle_id, created_at DESC) WHERE circle_id IS NOT NULL;
CREATE INDEX moment_grants_quintal_idx ON moment_grants (created_at DESC) WHERE target = 'quintal';

-- Down Migration
DROP TABLE moment_grants, circle_members, circles;
