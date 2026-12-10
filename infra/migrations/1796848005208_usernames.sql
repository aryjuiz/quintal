-- Up Migration
-- O @ de cada pessoa: minúsculas sem acento, de 3 a 20 letras, números ou _.
-- Nulo até a pessoa escolher, na primeira entrada depois do consentimento.
ALTER TABLE users ADD COLUMN username text UNIQUE;
ALTER TABLE users ADD CONSTRAINT users_username_format
  CHECK (username ~ '^[a-z0-9_]{3,20}$');

-- Down Migration
ALTER TABLE users DROP CONSTRAINT users_username_format;
ALTER TABLE users DROP COLUMN username;
