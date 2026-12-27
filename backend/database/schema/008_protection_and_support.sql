CREATE SCHEMA protection;

CREATE TABLE protection.protection_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  university_id UUID REFERENCES universities (id) ON DELETE SET NULL,
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  category TEXT NOT NULL,
  priority protection_priority NOT NULL DEFAULT 'normal',
  status protection_case_status NOT NULL DEFAULT 'new',
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT protection_case_category_ck CHECK (length(btrim(category)) > 0),
  CONSTRAINT protection_case_anonymous_ck CHECK (
    NOT is_anonymous OR reporter_user_id IS NULL
  ),
  CONSTRAINT protection_case_resolved_time_ck CHECK (
    resolved_at IS NULL OR resolved_at >= received_at
  ),
  CONSTRAINT protection_case_closed_time_ck CHECK (
    closed_at IS NULL OR closed_at >= received_at
  )
);

CREATE INDEX protection_cases_status_priority_idx
  ON protection.protection_cases (status, priority, received_at DESC);
CREATE INDEX protection_cases_reporter_idx
  ON protection.protection_cases (reporter_user_id, received_at DESC)
  WHERE reporter_user_id IS NOT NULL;
CREATE INDEX protection_cases_university_idx
  ON protection.protection_cases (university_id, status)
  WHERE university_id IS NOT NULL;

-- Narrative is separated from routing metadata and has stricter row-level access.
CREATE TABLE protection.protection_case_details (
  case_id UUID PRIMARY KEY
    REFERENCES protection.protection_cases (id) ON DELETE CASCADE,
  narrative TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT protection_case_narrative_ck CHECK (length(btrim(narrative)) > 0)
);

CREATE TABLE protection.sos_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  case_id UUID REFERENCES protection.protection_cases (id) ON DELETE SET NULL,
  status sos_alert_status NOT NULL DEFAULT 'open',
  location_latitude NUMERIC(9, 6),
  location_longitude NUMERIC(9, 6),
  location_shared_at TIMESTAMPTZ,
  acknowledged_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT sos_alert_coordinates_pair_ck CHECK (
    (location_latitude IS NULL AND location_longitude IS NULL) OR
    (location_latitude IS NOT NULL AND location_longitude IS NOT NULL)
  ),
  CONSTRAINT sos_alert_latitude_ck CHECK (
    location_latitude IS NULL OR location_latitude BETWEEN -90 AND 90
  ),
  CONSTRAINT sos_alert_longitude_ck CHECK (
    location_longitude IS NULL OR location_longitude BETWEEN -180 AND 180
  ),
  CONSTRAINT sos_alert_location_consent_ck CHECK (
    (location_latitude IS NULL AND location_shared_at IS NULL) OR
    (location_latitude IS NOT NULL AND location_shared_at IS NOT NULL)
  ),
  CONSTRAINT sos_alert_expiry_ck CHECK (expires_at > created_at)
);

CREATE INDEX sos_alerts_open_created_idx ON protection.sos_alerts (created_at DESC)
  WHERE status IN ('open', 'acknowledged');
CREATE INDEX sos_alerts_user_created_idx ON protection.sos_alerts (user_id, created_at DESC);

CREATE TABLE protection.case_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL
    REFERENCES protection.protection_cases (id) ON DELETE RESTRICT,
  assignee_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  assigned_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status case_assignment_status NOT NULL DEFAULT 'active',
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT case_assignment_end_time_ck CHECK (
    ended_at IS NULL OR ended_at >= assigned_at
  )
);

CREATE UNIQUE INDEX case_assignments_one_active_user_uq
  ON protection.case_assignments (case_id, assignee_user_id)
  WHERE status = 'active';
CREATE INDEX case_assignments_assignee_status_idx
  ON protection.case_assignments (assignee_user_id, status, assigned_at DESC);

CREATE TABLE protection.support_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  service_type TEXT NOT NULL,
  description TEXT,
  region TEXT,
  public_phone TEXT,
  public_email TEXT,
  website_url TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT support_service_name_ck CHECK (length(btrim(name)) > 0),
  CONSTRAINT support_service_type_ck CHECK (length(btrim(service_type)) > 0)
);

CREATE INDEX support_services_published_region_idx
  ON protection.support_services (region, service_type)
  WHERE is_published;

CREATE TABLE protection.case_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL
    REFERENCES protection.protection_cases (id) ON DELETE RESTRICT,
  author_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  visibility case_update_visibility NOT NULL DEFAULT 'internal',
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT case_update_body_ck CHECK (length(btrim(body)) > 0)
);

CREATE INDEX case_updates_case_created_idx
  ON protection.case_updates (case_id, created_at DESC);

CREATE TABLE protection.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL
    REFERENCES protection.protection_cases (id) ON DELETE RESTRICT,
  support_service_id UUID NOT NULL
    REFERENCES protection.support_services (id) ON DELETE RESTRICT,
  referred_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  status referral_status NOT NULL DEFAULT 'offered',
  offered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  confidential_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX referrals_case_status_idx ON protection.referrals (case_id, status);
CREATE INDEX referrals_service_status_idx
  ON protection.referrals (support_service_id, status);

-- This contains private object references only, never evidence bytes or signed URLs.
CREATE TABLE protection.confidential_evidence_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL
    REFERENCES protection.protection_cases (id) ON DELETE RESTRICT,
  file_id UUID NOT NULL REFERENCES file_metadata (id) ON DELETE RESTRICT,
  uploaded_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  evidence_kind TEXT NOT NULL,
  retention_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT evidence_kind_nonempty_ck CHECK (length(btrim(evidence_kind)) > 0),
  UNIQUE (case_id, file_id)
);

CREATE INDEX confidential_evidence_case_idx
  ON protection.confidential_evidence_metadata (case_id, created_at DESC);
