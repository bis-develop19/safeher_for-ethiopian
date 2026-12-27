-- One users row is the canonical identity for every platform person.
-- Roles, not frontend-supplied values, determine authorization.

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  status account_status NOT NULL DEFAULT 'pending',
  email_verified_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT users_email_nonempty_ck CHECK (length(btrim(email)) > 0),
  CONSTRAINT users_name_nonempty_ck CHECK (length(btrim(full_name)) > 0),
  CONSTRAINT users_password_bcrypt_format_ck CHECK (
    password_hash ~ $bcrypt$^\$2[aby]\$(0[4-9]|[12][0-9]|3[01])\$[./A-Za-z0-9]{53}$$bcrypt$
  ),
  CONSTRAINT users_language_code_ck CHECK (preferred_language IN ('en', 'am', 'ti', 'om', 'so'))
);

CREATE UNIQUE INDEX users_email_ci_uq ON users (lower(email));
CREATE INDEX users_status_created_idx ON users (status, created_at DESC);

CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT roles_code_format_ck CHECK (code ~ '^[a-z][a-z0-9_]{1,63}$'),
  CONSTRAINT roles_display_name_nonempty_ck CHECK (length(btrim(display_name)) > 0),
  UNIQUE (id, code)
);

CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT permissions_code_format_ck CHECK (code ~ '^[a-z][a-z0-9_.]{1,127}$'),
  CONSTRAINT permissions_description_nonempty_ck CHECK (length(btrim(description)) > 0)
);

CREATE TABLE role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles (id) ON DELETE RESTRICT,
  permission_id UUID NOT NULL REFERENCES permissions (id) ON DELETE RESTRICT,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (role_id, permission_id)
);

CREATE INDEX role_permissions_permission_idx ON role_permissions (permission_id);

CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  role_id UUID NOT NULL,
  role_code TEXT NOT NULL,
  granted_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ,
  UNIQUE (user_id, role_id),
  UNIQUE (user_id, role_code),
  FOREIGN KEY (role_id, role_code) REFERENCES roles (id, code) ON DELETE RESTRICT,
  CONSTRAINT user_roles_revocation_time_ck CHECK (
    revoked_at IS NULL OR revoked_at >= granted_at
  )
);

CREATE INDEX user_roles_active_role_idx
  ON user_roles (role_code, user_id)
  WHERE revoked_at IS NULL;

-- A revoked historical assignment is retained; this index permits at most one
-- currently active Main Admin assignment across the entire platform.
CREATE UNIQUE INDEX user_roles_single_active_main_admin_uq
  ON user_roles (role_code)
  WHERE role_code = 'main_admin' AND revoked_at IS NULL;

CREATE TABLE mentors (
  user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT,
  role_code TEXT NOT NULL DEFAULT 'mentor' CHECK (role_code = 'mentor'),
  expertise TEXT,
  qualifications TEXT,
  experience_years SMALLINT,
  availability TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT mentors_experience_nonnegative_ck CHECK (
    experience_years IS NULL OR experience_years >= 0
  ),
  FOREIGN KEY (user_id, role_code) REFERENCES user_roles (user_id, role_code) ON DELETE RESTRICT
);

CREATE TABLE admins (
  user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT,
  role_code TEXT NOT NULL CHECK (role_code IN ('main_admin', 'university_admin')),
  job_title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, role_code) REFERENCES user_roles (user_id, role_code) ON DELETE RESTRICT,
  UNIQUE (user_id, role_code)
);

CREATE TABLE authentication_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash BYTEA NOT NULL UNIQUE,
  user_agent TEXT,
  client_ip INET,
  expires_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT auth_session_token_hash_length_ck CHECK (octet_length(token_hash) = 32),
  CONSTRAINT auth_session_expiry_ck CHECK (expires_at > created_at)
);

CREATE INDEX authentication_sessions_user_live_idx
  ON authentication_sessions (user_id, expires_at DESC)
  WHERE revoked_at IS NULL;

CREATE TABLE password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash BYTEA NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT password_reset_hash_length_ck CHECK (octet_length(token_hash) = 32),
  CONSTRAINT password_reset_expiry_ck CHECK (expires_at > created_at)
);

CREATE INDEX password_reset_tokens_user_idx ON password_reset_tokens (user_id, expires_at DESC);

CREATE TABLE email_verification_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash BYTEA NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT email_verification_hash_length_ck CHECK (octet_length(token_hash) = 32),
  CONSTRAINT email_verification_expiry_ck CHECK (expires_at > created_at)
);

CREATE INDEX email_verification_tokens_user_idx
  ON email_verification_tokens (user_id, expires_at DESC);

-- Metadata only. File bytes and signed download URLs belong in private object
-- storage and must be released by an authorized backend endpoint.
CREATE TABLE file_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES users (id) ON DELETE RESTRICT,
  storage_provider TEXT NOT NULL,
  object_key TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  sha256 BYTEA,
  visibility file_visibility NOT NULL DEFAULT 'private',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT file_metadata_size_nonnegative_ck CHECK (file_size_bytes >= 0),
  CONSTRAINT file_metadata_sha256_length_ck CHECK (
    sha256 IS NULL OR octet_length(sha256) = 32
  ),
  CONSTRAINT file_metadata_key_nonempty_ck CHECK (length(btrim(object_key)) > 0),
  UNIQUE (storage_provider, object_key)
);

CREATE INDEX file_metadata_owner_created_idx ON file_metadata (owner_user_id, created_at DESC);
