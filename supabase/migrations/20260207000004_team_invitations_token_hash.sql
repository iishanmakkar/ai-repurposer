-- Migrate team_invitations from storing plaintext tokens to SHA-256 hashes.
-- The invite route now stores token_hash instead of token.
--
-- If the table already exists with a `token` column, rename it.
-- If creating fresh, just use token_hash directly.

DO $$
BEGIN
  -- Check if team_invitations table exists and has a 'token' column
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'team_invitations' AND column_name = 'token'
  ) THEN
    -- Rename token -> token_hash
    ALTER TABLE team_invitations RENAME COLUMN token TO token_hash;
  END IF;
END $$;

-- If the table doesn't exist yet, create it
CREATE TABLE IF NOT EXISTS team_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  token_hash TEXT NOT NULL,
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE team_invitations ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_team_invitations_token_hash ON team_invitations(token_hash);
CREATE INDEX IF NOT EXISTS idx_team_invitations_email ON team_invitations(email);
