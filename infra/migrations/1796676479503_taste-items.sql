-- Up Migration

-- O catálogo de gostos. Um item de provedor (Open Library) é dado público e
-- compartilhado: a mesma obra é uma linha só, atualizada a cada busca
-- (`fetched_at`). Um item escrito à mão é da pessoa que escreveu (`owner_id`)
-- e nunca é reaproveitado por outra.
CREATE TABLE taste_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('book')),
  provider text NOT NULL CHECK (provider IN ('openlibrary', 'manual')),
  external_id text CHECK (char_length(external_id) BETWEEN 1 AND 100),
  owner_id text REFERENCES users (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 300),
  creator text CHECK (char_length(creator) BETWEEN 1 AND 300),
  year smallint CHECK (year BETWEEN 1 AND 2100),
  cover_url text CHECK (char_length(cover_url) <= 2048),
  snapshot jsonb NOT NULL DEFAULT '{}',
  fetched_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, external_id),
  -- Provedor tem id externo e nenhum dono; o escrito à mão, o contrário.
  CHECK ((provider = 'manual') = (external_id IS NULL)),
  CHECK ((provider = 'manual') = (owner_id IS NOT NULL))
);
CREATE INDEX taste_items_owner_idx ON taste_items (owner_id) WHERE owner_id IS NOT NULL;

-- O gosto mora no momento (a plateia é a do momento): o item, o status e a
-- nota em meias estrelas (1 = ½ estrela, 10 = 5 estrelas).
ALTER TABLE moments
  ADD COLUMN taste_item_id uuid REFERENCES taste_items (id),
  ADD COLUMN taste_status text CHECK (taste_status IN ('want', 'doing', 'done', 'again')),
  ADD COLUMN rating smallint CHECK (rating BETWEEN 1 AND 10),
  ADD CONSTRAINT moments_taste_item_status_check CHECK ((taste_item_id IS NULL) = (taste_status IS NULL)),
  ADD CONSTRAINT moments_taste_item_rating_check CHECK (rating IS NULL OR (taste_status IS NOT NULL AND taste_status <> 'want'));
CREATE INDEX moments_taste_item_idx ON moments (taste_item_id) WHERE taste_item_id IS NOT NULL;

-- Down Migration
ALTER TABLE moments
  DROP COLUMN rating,
  DROP COLUMN taste_status,
  DROP COLUMN taste_item_id;
DROP TABLE taste_items;
