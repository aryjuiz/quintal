-- Up Migration

-- Filmes e séries (TMDB) entram no catálogo de gostos. Um filme e uma série
-- com o mesmo número no TMDB são obras diferentes: o id externo leva o tipo
-- ("movie:603", "tv:1396").
ALTER TABLE taste_items
  DROP CONSTRAINT taste_items_kind_check,
  ADD CONSTRAINT taste_items_kind_check CHECK (kind IN ('book', 'film', 'series')),
  DROP CONSTRAINT taste_items_provider_check,
  ADD CONSTRAINT taste_items_provider_check CHECK (provider IN ('openlibrary', 'tmdb', 'manual'));

-- O TMDB pede que os dados guardados sejam atualizados em até 6 meses: a
-- atualização procura pelos mais antigos.
CREATE INDEX taste_items_fetched_idx ON taste_items (fetched_at) WHERE provider = 'tmdb';

-- Down Migration
DROP INDEX taste_items_fetched_idx;
UPDATE moments SET taste_item_id = NULL, taste_status = NULL, rating = NULL
  WHERE taste_item_id IN (SELECT id FROM taste_items WHERE kind <> 'book');
DELETE FROM taste_items WHERE kind <> 'book';
ALTER TABLE taste_items
  DROP CONSTRAINT taste_items_kind_check,
  ADD CONSTRAINT taste_items_kind_check CHECK (kind IN ('book')),
  DROP CONSTRAINT taste_items_provider_check,
  ADD CONSTRAINT taste_items_provider_check CHECK (provider IN ('openlibrary', 'manual'));
