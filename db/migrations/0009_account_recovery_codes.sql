-- Password recovery without an email provider: one-time high-entropy recovery codes.
CREATE TABLE IF NOT EXISTS account_recovery_codes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 code_hash varchar(64) NOT NULL UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS account_recovery_codes_user_idx ON account_recovery_codes(user_id);
