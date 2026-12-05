-- Up Migration
CREATE TABLE deletion_requests (
  user_id text PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  requested_at timestamptz NOT NULL DEFAULT now(),
  scheduled_for timestamptz NOT NULL,
  canceled_at timestamptz
);

-- Down Migration
DROP TABLE deletion_requests;
