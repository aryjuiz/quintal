-- Up Migration

-- As fotos das pessoas. Uma linha nasce `pending` quando o upload é pedido (só
-- o tipo e o tamanho são conhecidos) e vira `ready` quando o servidor processa
-- o arquivo: aí largura, altura e a prévia borrada passam a existir. Dois
-- estados bastam, sem fila. O arquivo em si mora no bucket, nunca no banco.
CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('moment', 'avatar', 'cover')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready')),
  content_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  width int CHECK (width > 0),
  height int CHECK (height > 0),
  -- Prévia borrada como `data:` WebP minúsculo, para o `placeholder` do next/image.
  placeholder text CHECK (char_length(placeholder) <= 2000),
  alt text CHECK (char_length(alt) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  ready_at timestamptz,
  -- Nome explícito: o automático (`media_status_check`) já pertence ao CHECK da coluna.
  CONSTRAINT media_ready_has_data CHECK (
    status <> 'ready'
    OR (width IS NOT NULL AND height IS NOT NULL AND placeholder IS NOT NULL)
  )
);
CREATE INDEX media_owner_status_created_idx ON media (owner_id, status, created_at);

-- O vínculo entre momento e foto. Apagar o momento apaga só o vínculo; a
-- `media` fica para a limpeza apagar também o arquivo no bucket. Uma foto
-- pertence a um momento só (UNIQUE), com até 4 posições (0 a 3). A chave
-- primária é adiável para trocar duas posições dentro de uma transação.
CREATE TABLE moment_media (
  moment_id uuid NOT NULL REFERENCES moments (id) ON DELETE CASCADE,
  media_id uuid NOT NULL UNIQUE REFERENCES media (id) ON DELETE CASCADE,
  position smallint NOT NULL CHECK (position BETWEEN 0 AND 3),
  PRIMARY KEY (moment_id, position) DEFERRABLE INITIALLY DEFERRED
);

-- Foto de perfil e capa: se a media some, a coluna volta a nulo.
ALTER TABLE users
  ADD COLUMN avatar_media_id uuid REFERENCES media (id) ON DELETE SET NULL,
  ADD COLUMN cover_media_id uuid REFERENCES media (id) ON DELETE SET NULL;

-- Down Migration
ALTER TABLE users
  DROP COLUMN cover_media_id,
  DROP COLUMN avatar_media_id;
DROP TABLE moment_media;
DROP TABLE media;
