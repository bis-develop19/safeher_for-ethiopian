CREATE TABLE innovation_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  university_id UUID REFERENCES universities (id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  description TEXT,
  status innovation_project_status NOT NULL DEFAULT 'idea',
  visibility TEXT NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('private', 'university', 'public')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT innovation_project_title_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT innovation_project_problem_ck CHECK (length(btrim(problem_statement)) > 0),
  CONSTRAINT innovation_project_university_visibility_ck CHECK (
    visibility <> 'university' OR university_id IS NOT NULL
  )
);

CREATE INDEX innovation_projects_owner_status_idx ON innovation_projects (owner_user_id, status);
CREATE INDEX innovation_projects_university_status_idx ON innovation_projects (university_id, status);

CREATE TABLE startup_ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL UNIQUE REFERENCES innovation_projects (id) ON DELETE CASCADE,
  target_market TEXT,
  value_proposition TEXT,
  business_model TEXT,
  stage TEXT CHECK (stage IS NULL OR stage IN ('concept', 'validation', 'prototype', 'launched')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES innovation_projects (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  member_role TEXT NOT NULL DEFAULT 'member'
    CHECK (member_role IN ('owner', 'member', 'advisor')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  UNIQUE (project_id, user_id),
  CONSTRAINT project_member_dates_ck CHECK (left_at IS NULL OR left_at >= joined_at)
);

CREATE INDEX project_members_user_idx ON project_members (user_id, project_id);

CREATE TABLE competitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_organization_id UUID REFERENCES organizations (id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  opens_at TIMESTAMPTZ,
  deadline_at TIMESTAMPTZ,
  status competition_status NOT NULL DEFAULT 'draft',
  created_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT competitions_title_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT competitions_description_ck CHECK (length(btrim(description)) > 0),
  CONSTRAINT competitions_deadline_ck CHECK (
    opens_at IS NULL OR deadline_at IS NULL OR deadline_at > opens_at
  )
);

CREATE INDEX competitions_status_deadline_idx ON competitions (status, deadline_at);

CREATE TABLE competition_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID NOT NULL REFERENCES competitions (id) ON DELETE RESTRICT,
  project_id UUID NOT NULL REFERENCES innovation_projects (id) ON DELETE RESTRICT,
  submitted_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  submitted_at TIMESTAMPTZ,
  status application_status NOT NULL DEFAULT 'draft',
  reviewer_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  review_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (competition_id, project_id)
);

CREATE INDEX competition_entries_project_idx ON competition_entries (project_id, status);
CREATE INDEX competition_entries_review_queue_idx
  ON competition_entries (competition_id, status, submitted_at);

CREATE TABLE funding_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  eligibility_summary TEXT,
  amount_min NUMERIC(14, 2),
  amount_max NUMERIC(14, 2),
  currency_code CHAR(3),
  deadline DATE,
  status opportunity_status NOT NULL DEFAULT 'draft',
  created_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT funding_opportunity_title_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT funding_opportunity_description_ck CHECK (length(btrim(description)) > 0),
  CONSTRAINT funding_opportunity_amount_ck CHECK (
    (amount_min IS NULL OR amount_min >= 0) AND
    (amount_max IS NULL OR amount_max >= 0) AND
    (amount_min IS NULL OR amount_max IS NULL OR amount_max >= amount_min)
  ),
  CONSTRAINT funding_opportunity_currency_ck CHECK (
    currency_code IS NULL OR currency_code ~ '^[A-Z]{3}$'
  )
);

CREATE INDEX funding_opportunities_status_deadline_idx
  ON funding_opportunities (status, deadline);

CREATE TABLE funding_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funding_opportunity_id UUID NOT NULL
    REFERENCES funding_opportunities (id) ON DELETE RESTRICT,
  project_id UUID NOT NULL REFERENCES innovation_projects (id) ON DELETE RESTRICT,
  applicant_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status application_status NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  reviewed_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  decision_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (funding_opportunity_id, project_id)
);

CREATE INDEX funding_applications_applicant_status_idx
  ON funding_applications (applicant_user_id, status, created_at DESC);
