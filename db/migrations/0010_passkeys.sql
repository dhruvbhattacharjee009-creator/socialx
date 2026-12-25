-- Additive passkey support. Existing users, sessions and social data remain untouched.
CREATE TABLE IF NOT EXISTS passkey_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_id text NOT NULL UNIQUE,
  public_key text NOT NULL,
  counter bigint NOT NULL DEFAULT 0,
  transports text[] NOT NULL DEFAULT '{}',
  device_type varchar(32),
  backed_up boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
CREATE INDEX IF NOT EXISTS passkey_credentials_user_idx ON passkey_credentials(user_id);
CREATE TABLE IF NOT EXISTS passkey_challenges (
  id varchar(64) PRIMARY KEY,
  user_id text REFERENCES users(id) ON DELETE CASCADE,
  pending_user_id text,
  pending_user_name varchar(80),
  pending_user_email text,
  purpose varchar(24) NOT NULL CHECK (purpose IN ('registration','authentication')),
  challenge text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS passkey_challenges_expiry_idx ON passkey_challenges(expires_at);
