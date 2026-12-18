-- Up Migration

-- O catálogo de lugares, como `taste_items`: dado público do OpenStreetMap
-- (via Photon), uma linha por objeto, atualizada a cada busca (`fetched_at`).
-- Nada da pessoa mora aqui: quem buscou e o termo não são guardados. A
-- precisão é o quanto o lugar revela (cidade, bairro ou ponto com nome,
-- nunca endereço com número); as coordenadas ficam em 5 casas.
CREATE TABLE places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('photon')),
  osm_type char(1) NOT NULL CHECK (osm_type IN ('N', 'W', 'R')),
  osm_id bigint NOT NULL,
  precision text NOT NULL CHECK (precision IN ('city', 'district', 'point')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  district text CHECK (char_length(district) BETWEEN 1 AND 200),
  city text CHECK (char_length(city) BETWEEN 1 AND 200),
  state text CHECK (char_length(state) BETWEEN 1 AND 200),
  country_code char(2),
  lat numeric(8, 5) NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lon numeric(8, 5) NOT NULL CHECK (lon BETWEEN -180 AND 180),
  fetched_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (osm_type, osm_id)
);

-- Down Migration

DROP TABLE places;
