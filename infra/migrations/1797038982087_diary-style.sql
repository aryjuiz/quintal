-- Up Migration
ALTER TABLE users
  ADD COLUMN diary_color text NOT NULL DEFAULT 'cafe'
    CHECK (diary_color IN ('cafe', 'ameixa', 'grafite', 'oliva')),
  ADD COLUMN diary_cover text NOT NULL DEFAULT 'lisa'
    CHECK (diary_cover IN ('lisa', 'pauta', 'quadriculado', 'pontilhado')),
  ADD COLUMN diary_font text NOT NULL DEFAULT 'livro'
    CHECK (diary_font IN ('livro', 'revista', 'legivel', 'maquina'));

-- Down Migration
ALTER TABLE users
  DROP COLUMN diary_color,
  DROP COLUMN diary_cover,
  DROP COLUMN diary_font;
