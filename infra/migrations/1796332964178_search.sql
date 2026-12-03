-- Up Migration
CREATE TEXT SEARCH CONFIGURATION public.pt_unaccent (COPY = pg_catalog.portuguese);
ALTER TEXT SEARCH CONFIGURATION public.pt_unaccent
  ALTER MAPPING FOR hword, hword_part, word WITH public.unaccent, portuguese_stem;

ALTER TABLE moments ADD COLUMN search_tsv tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('public.pt_unaccent', body), 'A') ||
  setweight(to_tsvector('public.pt_unaccent', coalesce(context_song ->> 'title', '') || ' ' || coalesce(context_song ->> 'artist', '')), 'B')
) STORED;
CREATE INDEX moments_search_idx ON moments USING gin (search_tsv);

-- Down Migration
DROP INDEX moments_search_idx;
ALTER TABLE moments DROP COLUMN search_tsv;
DROP TEXT SEARCH CONFIGURATION public.pt_unaccent;
