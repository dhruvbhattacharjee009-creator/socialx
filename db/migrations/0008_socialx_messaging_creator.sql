-- SOCIALX 4.1 additive migration. Review and apply through the normal migration workflow.
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS description varchar(500);
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS member_permissions jsonb NOT NULL DEFAULT '{"send_messages":"all","add_members":"admins","edit_group":"admins"}'::jsonb;
ALTER TABLE conversation_members ADD COLUMN IF NOT EXISTS role varchar(20) NOT NULL DEFAULT 'member';
ALTER TABLE conversation_members ADD COLUMN IF NOT EXISTS muted_until timestamptz;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS message_type varchar(20) NOT NULL DEFAULT 'text';
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_url text;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_type varchar(100);
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_duration_seconds integer;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_size_bytes bigint;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_id uuid REFERENCES messages(id) ON DELETE SET NULL;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS pinned_at timestamptz;
UPDATE conversation_members cm SET role='admin' FROM conversations c WHERE cm.conversation_id=c.id AND cm.user_id=c.created_by AND c.type='group' AND cm.role='member';
CREATE TABLE IF NOT EXISTS post_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 media_url text NOT NULL,
 media_type varchar(24) NOT NULL,
 position integer NOT NULL DEFAULT 0,
 alt_text varchar(300),
 width integer,
 height integer,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_media_post_position_idx ON post_media(post_id,position);
CREATE INDEX IF NOT EXISTS messages_pinned_idx ON messages(conversation_id,pinned_at) WHERE pinned_at IS NOT NULL;
CREATE TABLE IF NOT EXISTS conversation_invites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 token_hash text NOT NULL UNIQUE,
 created_by text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at timestamptz,
 max_uses integer,
 use_count integer NOT NULL DEFAULT 0,
 revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS socialx_surveys (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 slug varchar(80) NOT NULL UNIQUE,
 title varchar(160) NOT NULL,
 version integer NOT NULL DEFAULT 1,
 is_active boolean NOT NULL DEFAULT true,
 closes_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS socialx_survey_responses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 survey_id uuid NOT NULL REFERENCES socialx_surveys(id) ON DELETE CASCADE,
 user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 answers jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(survey_id,user_id)
);
CREATE TABLE IF NOT EXISTS socialx_calls (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 caller_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 callee_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 call_type varchar(10) NOT NULL CHECK(call_type IN ('audio','video')),
 status varchar(20) NOT NULL DEFAULT 'ringing' CHECK(status IN ('ringing','accepted','declined','ended','missed')),
 offer jsonb,
 answer jsonb,
 caller_candidate jsonb,
 callee_candidate jsonb,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS socialx_calls_incoming_idx ON socialx_calls(callee_id,status,created_at DESC);
INSERT INTO socialx_surveys(slug,title,version,is_active)
VALUES('socialx-41-feedback','Help shape SOCIALX 4.1',1,true)
ON CONFLICT(slug) DO NOTHING;
