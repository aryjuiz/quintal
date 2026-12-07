-- Up Migration
CREATE TABLE app_rate_limits (
  key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  count integer NOT NULL
);

-- Down Migration
DROP TABLE app_rate_limits;
