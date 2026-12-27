CREATE TABLE training_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  provider_organization_id UUID REFERENCES organizations (id) ON DELETE RESTRICT,
  university_id UUID REFERENCES universities (id) ON DELETE RESTRICT,
  created_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  status training_status NOT NULL DEFAULT 'draft',
  capacity INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT training_program_title_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT training_program_description_ck CHECK (length(btrim(description)) > 0),
  CONSTRAINT training_program_dates_ck CHECK (
    starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at
  ),
  CONSTRAINT training_program_capacity_ck CHECK (capacity IS NULL OR capacity > 0)
);

CREATE INDEX training_programs_status_start_idx ON training_programs (status, starts_at);
CREATE INDEX training_programs_university_idx
  ON training_programs (university_id, status)
  WHERE university_id IS NOT NULL;

CREATE TABLE training_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  training_program_id UUID NOT NULL REFERENCES training_programs (id) ON DELETE RESTRICT,
  learner_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status training_enrollment_status NOT NULL DEFAULT 'enrolled',
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT training_enrollment_completion_ck CHECK (
    status <> 'completed' OR completed_at IS NOT NULL
  ),
  UNIQUE (training_program_id, learner_user_id)
);

CREATE INDEX training_enrollments_learner_status_idx
  ON training_enrollments (learner_user_id, status);

CREATE TABLE skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT skills_name_nonempty_ck CHECK (length(btrim(name)) > 0)
);

CREATE UNIQUE INDEX skills_name_ci_uq ON skills (lower(name));

CREATE TABLE user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  skill_id UUID NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
  proficiency_level TEXT CHECK (
    proficiency_level IS NULL OR
    proficiency_level IN ('beginner', 'intermediate', 'advanced', 'expert')
  ),
  years_experience NUMERIC(4, 1),
  verified_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, skill_id),
  CONSTRAINT user_skills_experience_ck CHECK (
    years_experience IS NULL OR years_experience >= 0
  ),
  CONSTRAINT user_skills_verification_ck CHECK (
    (verified_by_user_id IS NULL AND verified_at IS NULL) OR
    (verified_by_user_id IS NOT NULL AND verified_at IS NOT NULL)
  )
);

CREATE INDEX user_skills_skill_idx ON user_skills (skill_id, user_id);

CREATE TABLE certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  training_enrollment_id UUID REFERENCES training_enrollments (id) ON DELETE RESTRICT,
  issued_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  file_id UUID REFERENCES file_metadata (id) ON DELETE RESTRICT,
  certificate_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  status certificate_status NOT NULL DEFAULT 'issued',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT certificate_title_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT certificate_code_ck CHECK (length(btrim(certificate_code)) > 0),
  CONSTRAINT certificate_expiry_ck CHECK (expires_at IS NULL OR expires_at > issued_at)
);

CREATE INDEX certificates_recipient_issued_idx
  ON certificates (recipient_user_id, issued_at DESC);

CREATE TABLE career_profiles (
  user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT,
  headline TEXT,
  summary TEXT,
  portfolio_url TEXT,
  resume_file_id UUID REFERENCES file_metadata (id) ON DELETE RESTRICT,
  visibility TEXT NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('private', 'mentors', 'public')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
