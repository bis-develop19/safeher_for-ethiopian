CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind conversation_kind NOT NULL DEFAULT 'direct',
  collaboration_request_id UUID
    REFERENCES mentor_collaboration_requests (id) ON DELETE RESTRICT,
  created_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT conversation_collaboration_kind_ck CHECK (
    (kind = 'collaboration' AND collaboration_request_id IS NOT NULL) OR
    (kind <> 'collaboration' AND collaboration_request_id IS NULL)
  )
);

CREATE INDEX conversations_collaboration_idx
  ON conversations (collaboration_request_id)
  WHERE collaboration_request_id IS NOT NULL;

CREATE TABLE conversation_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  last_read_at TIMESTAMPTZ,
  UNIQUE (conversation_id, user_id),
  CONSTRAINT conversation_participant_dates_ck CHECK (
    left_at IS NULL OR left_at >= joined_at
  )
);

CREATE INDEX conversation_participants_user_idx
  ON conversation_participants (user_id, conversation_id);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations (id) ON DELETE RESTRICT,
  sender_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  body TEXT NOT NULL,
  attachment_file_id UUID REFERENCES file_metadata (id) ON DELETE RESTRICT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  edited_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  CONSTRAINT messages_body_or_attachment_ck CHECK (
    length(btrim(body)) > 0 OR attachment_file_id IS NOT NULL
  )
);

CREATE INDEX messages_conversation_sent_idx ON messages (conversation_id, sent_at);
CREATE INDEX messages_sender_sent_idx ON messages (sender_user_id, sent_at DESC);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  category notification_category NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT notifications_title_nonempty_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT notifications_body_nonempty_ck CHECK (length(btrim(body)) > 0)
);

CREATE INDEX notifications_unread_recipient_idx
  ON notifications (recipient_user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE TABLE content_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  post_id UUID REFERENCES posts (id) ON DELETE RESTRICT,
  comment_id UUID REFERENCES comments (id) ON DELETE RESTRICT,
  message_id UUID REFERENCES messages (id) ON DELETE RESTRICT,
  reason_code TEXT NOT NULL,
  description TEXT,
  status content_report_status NOT NULL DEFAULT 'open',
  reviewed_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT content_reports_one_target_ck CHECK (
    num_nonnulls(post_id, comment_id, message_id) = 1
  ),
  CONSTRAINT content_reports_reason_ck CHECK (length(btrim(reason_code)) > 0)
);

CREATE INDEX content_reports_status_created_idx ON content_reports (status, created_at);
CREATE INDEX content_reports_reporter_idx ON content_reports (reporter_user_id, created_at DESC);

-- Append-only event record. Do not place passwords, tokens, case narratives, or
-- other sensitive payloads in metadata.
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  action_code TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID,
  university_id UUID REFERENCES universities (id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  client_ip INET,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT audit_action_nonempty_ck CHECK (length(btrim(action_code)) > 0),
  CONSTRAINT audit_target_type_nonempty_ck CHECK (length(btrim(target_type)) > 0),
  CONSTRAINT audit_metadata_object_ck CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE INDEX audit_logs_actor_time_idx ON audit_logs (actor_user_id, occurred_at DESC);
CREATE INDEX audit_logs_target_time_idx ON audit_logs (target_type, target_id, occurred_at DESC);
CREATE INDEX audit_logs_university_time_idx
  ON audit_logs (university_id, occurred_at DESC)
  WHERE university_id IS NOT NULL;

CREATE TABLE system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT system_setting_key_ck CHECK (
    setting_key ~ '^[a-z][a-z0-9_.-]{1,127}$'
  ),
  CONSTRAINT system_setting_value_not_null_ck CHECK (setting_value IS NOT NULL)
);
