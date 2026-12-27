CREATE TABLE universities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  region TEXT NOT NULL,
  country_code CHAR(2) NOT NULL DEFAULT 'ET',
  description TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  website_url TEXT,
  status university_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT universities_code_format_ck CHECK (code ~ '^[A-Z0-9_-]{2,20}$'),
  CONSTRAINT universities_name_nonempty_ck CHECK (length(btrim(name)) > 0),
  CONSTRAINT universities_city_nonempty_ck CHECK (length(btrim(city)) > 0),
  CONSTRAINT universities_region_nonempty_ck CHECK (length(btrim(region)) > 0),
  CONSTRAINT universities_country_code_ck CHECK (country_code ~ '^[A-Z]{2}$')
);

CREATE UNIQUE INDEX universities_code_uq ON universities (upper(code));
CREATE UNIQUE INDEX universities_name_ci_uq ON universities (lower(name));
CREATE INDEX universities_status_region_idx ON universities (status, region);

-- A user may optionally be affiliated with one university. This is profile
-- context, not authority to access university-scoped records.
ALTER TABLE users
  ADD COLUMN university_id UUID REFERENCES universities (id) ON DELETE SET NULL;

CREATE INDEX users_university_id_idx ON users (university_id);

CREATE TABLE admin_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES admins (user_id) ON DELETE RESTRICT,
  admin_role_code TEXT NOT NULL DEFAULT 'university_admin'
    CHECK (admin_role_code = 'university_admin'),
  university_id UUID NOT NULL REFERENCES universities (id) ON DELETE RESTRICT,
  assigned_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  assigner_role_code TEXT NOT NULL DEFAULT 'main_admin'
    CHECK (assigner_role_code = 'main_admin'),
  status admin_assignment_status NOT NULL DEFAULT 'invited',
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  end_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (admin_user_id, admin_role_code)
    REFERENCES user_roles (user_id, role_code) ON DELETE RESTRICT,
  FOREIGN KEY (admin_user_id, admin_role_code)
    REFERENCES admins (user_id, role_code) ON DELETE RESTRICT,
  FOREIGN KEY (assigned_by_user_id, assigner_role_code)
    REFERENCES user_roles (user_id, role_code) ON DELETE RESTRICT,
  CONSTRAINT admin_assignment_dates_ck CHECK (
    (status = 'invited' AND activated_at IS NULL AND ended_at IS NULL) OR
    (status = 'active' AND activated_at IS NOT NULL AND ended_at IS NULL) OR
    (status IN ('revoked', 'replaced') AND activated_at IS NOT NULL AND ended_at IS NOT NULL)
  ),
  CONSTRAINT admin_assignment_end_reason_ck CHECK (
    status NOT IN ('revoked', 'replaced') OR length(btrim(coalesce(end_reason, ''))) > 0
  )
);

-- Enforces at most one active University Admin per university and at most one
-- active university assignment for any one admin account.
CREATE UNIQUE INDEX admin_assignments_one_active_per_university_uq
  ON admin_assignments (university_id) WHERE status = 'active';
CREATE UNIQUE INDEX admin_assignments_one_active_per_admin_uq
  ON admin_assignments (admin_user_id) WHERE status = 'active';
CREATE INDEX admin_assignments_admin_history_idx
  ON admin_assignments (admin_user_id, invited_at DESC);

CREATE TABLE mentor_collaboration_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_user_id UUID NOT NULL REFERENCES mentors (user_id) ON DELETE RESTRICT,
  university_id UUID NOT NULL REFERENCES universities (id) ON DELETE RESTRICT,
  initiated_by collaboration_initiator NOT NULL,
  initiated_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  initiated_by_role_code TEXT NOT NULL,
  purpose TEXT NOT NULL,
  teaching_area TEXT,
  proposed_schedule TEXT,
  support_offered TEXT,
  availability TEXT,
  message TEXT,
  status collaboration_status NOT NULL DEFAULT 'pending',
  reviewed_by_admin_user_id UUID REFERENCES admins (user_id) ON DELETE RESTRICT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (initiated_by_user_id, initiated_by_role_code)
    REFERENCES user_roles (user_id, role_code) ON DELETE RESTRICT,
  CONSTRAINT collaboration_initiator_role_ck CHECK (
    (initiated_by = 'mentor' AND initiated_by_role_code = 'mentor') OR
    (initiated_by = 'university_admin' AND initiated_by_role_code = 'university_admin')
  ),
  CONSTRAINT collaboration_purpose_nonempty_ck CHECK (length(btrim(purpose)) > 0)
);

CREATE UNIQUE INDEX collaboration_one_open_pair_uq
  ON mentor_collaboration_requests (mentor_user_id, university_id)
  WHERE status IN ('pending', 'accepted', 'more_information');
CREATE INDEX collaboration_university_status_created_idx
  ON mentor_collaboration_requests (university_id, status, created_at DESC);
CREATE INDEX collaboration_mentor_created_idx
  ON mentor_collaboration_requests (mentor_user_id, created_at DESC);

CREATE TABLE collaboration_history_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collaboration_request_id UUID NOT NULL
    REFERENCES mentor_collaboration_requests (id) ON DELETE RESTRICT,
  actor_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  from_status collaboration_status,
  to_status collaboration_status,
  note TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT collaboration_history_action_nonempty_ck CHECK (length(btrim(action)) > 0)
);

CREATE INDEX collaboration_history_request_time_idx
  ON collaboration_history_events (collaboration_request_id, occurred_at DESC);
