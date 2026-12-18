-- Up Migration

-- O lugar do momento: o objeto do catálogo comum e a precisão em que a pessoa
-- o escolheu, copiada na hora de guardar (`places.precision` é a da busca mais
-- recente de qualquer pessoa e pode mudar depois). Uma coluna sem a outra não
-- existe. Só o id do catálogo é guardado: nada de coordenada no momento.
ALTER TABLE moments
  ADD COLUMN place_id uuid REFERENCES places (id),
  ADD COLUMN place_precision text
    CONSTRAINT moments_place_precision_values
    CHECK (place_precision IN ('city', 'district', 'point')),
  ADD CONSTRAINT moments_place_with_precision
    CHECK ((place_id IS NULL) = (place_precision IS NULL));

CREATE INDEX moments_place_id_idx ON moments (place_id) WHERE place_id IS NOT NULL;

-- Down Migration

DROP INDEX moments_place_id_idx;
ALTER TABLE moments
  DROP CONSTRAINT moments_place_with_precision,
  DROP COLUMN place_precision,
  DROP COLUMN place_id;
