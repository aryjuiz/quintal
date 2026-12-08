-- Up Migration
-- Passkeys (WebAuthn) do plugin do Better Auth. A chave pública não é segredo,
-- mas não sai no export: só o nome e a data servem para a pessoa.
CREATE TABLE passkeys (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name text CHECK (char_length(name) BETWEEN 1 AND 60),
  public_key text NOT NULL,
  credential_id text NOT NULL UNIQUE,
  -- O contador do autenticador é um inteiro de 32 bits sem sinal.
  counter bigint NOT NULL CHECK (counter >= 0),
  device_type text NOT NULL,
  backed_up boolean NOT NULL,
  transports text,
  aaguid text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX passkeys_user_id_idx ON passkeys (user_id);

-- Down Migration
DROP TABLE passkeys;
