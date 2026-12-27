CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  organization_type TEXT NOT NULL
    CHECK (organization_type IN ('scholarship_provider', 'employer', 'funding_provider', 'partner', 'other')),
  website_url TEXT,
  public_contact_email TEXT,
  country_code CHAR(2),
  verified_at TIMESTAMPTZ,
  created_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT organizations_name_nonempty_ck CHECK (length(btrim(name)) > 0),
  CONSTRAINT organizations_country_code_ck CHECK (
    country_code IS NULL OR country_code ~ '^[A-Z]{2}$'
  )
);

CREATE UNIQUE INDEX organizations_name_country_ci_uq
  ON organizations (lower(name), coalesce(country_code, ''));

CREATE TABLE employers (
  organization_id UUID PRIMARY KEY REFERENCES organizations (id) ON DELETE RESTRICT,
  industry TEXT,
  verification_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT,
  created_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  kind scholarship_kind NOT NULL DEFAULT 'scholarship',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  eligibility_summary TEXT,
  country_code CHAR(2),
  study_level TEXT,
  field_of_study TEXT,
  funding funding_kind NOT NULL DEFAULT 'other',
  amount NUMERIC(14, 2),
  currency_code CHAR(3),
  opening_date DATE,
  deadline DATE,
  official_url TEXT,
  application_url TEXT,
  contact_email TEXT,
  status opportunity_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT scholarships_title_nonempty_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT scholarships_description_nonempty_ck CHECK (length(btrim(description)) > 0),
  CONSTRAINT scholarships_study_level_ck CHECK (
    study_level IS NULL OR study_level IN ('undergraduate', 'masters', 'phd', 'other')
  ),
  CONSTRAINT scholarships_amount_ck CHECK (amount IS NULL OR amount >= 0),
  CONSTRAINT scholarships_currency_ck CHECK (
    (amount IS NULL AND currency_code IS NULL) OR
    (amount IS NOT NULL AND currency_code ~ '^[A-Z]{3}$')
  ),
  CONSTRAINT scholarships_dates_ck CHECK (
    opening_date IS NULL OR deadline IS NULL OR deadline >= opening_date
  ),
  CONSTRAINT scholarships_country_code_ck CHECK (
    country_code IS NULL OR country_code ~ '^[A-Z]{2}$'
  )
);

CREATE INDEX scholarships_status_deadline_idx ON scholarships (status, deadline);
CREATE INDEX scholarships_provider_idx ON scholarships (provider_organization_id, status);

CREATE TABLE scholarship_eligibility_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scholarship_id UUID NOT NULL REFERENCES scholarships (id) ON DELETE CASCADE,
  requirement_code TEXT NOT NULL,
  description TEXT NOT NULL,
  criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT scholarship_requirement_code_ck CHECK (
    requirement_code ~ '^[a-z][a-z0-9_]{1,63}$'
  ),
  CONSTRAINT scholarship_requirement_description_ck CHECK (
    length(btrim(description)) > 0
  ),
  CONSTRAINT scholarship_requirement_criteria_object_ck CHECK (
    jsonb_typeof(criteria) = 'object'
  ),
  UNIQUE (scholarship_id, requirement_code)
);

CREATE TABLE scholarship_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scholarship_id UUID NOT NULL REFERENCES scholarships (id) ON DELETE RESTRICT,
  applicant_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status application_status NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  reviewer_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  decision_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT scholarship_application_submission_ck CHECK (
    status IN ('draft', 'withdrawn') OR submitted_at IS NOT NULL
  ),
  UNIQUE (scholarship_id, applicant_user_id)
);

CREATE INDEX scholarship_applications_applicant_status_idx
  ON scholarship_applications (applicant_user_id, status, created_at DESC);
CREATE INDEX scholarship_applications_review_queue_idx
  ON scholarship_applications (status, submitted_at)
  WHERE status IN ('submitted', 'under_review');

CREATE TABLE application_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scholarship_application_id UUID NOT NULL
    REFERENCES scholarship_applications (id) ON DELETE CASCADE,
  file_id UUID NOT NULL REFERENCES file_metadata (id) ON DELETE RESTRICT,
  document_type TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT application_document_type_nonempty_ck CHECK (
    length(btrim(document_type)) > 0
  ),
  UNIQUE (scholarship_application_id, file_id)
);

CREATE INDEX application_documents_application_idx
  ON application_documents (scholarship_application_id);

-- One normalized table covers internships and jobs; kind distinguishes the
-- user-facing opportunity category without duplicating application workflows.
CREATE TABLE career_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_organization_id UUID NOT NULL REFERENCES employers (organization_id) ON DELETE RESTRICT,
  kind opportunity_kind NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT,
  is_remote BOOLEAN NOT NULL DEFAULT false,
  employment_type TEXT,
  salary_min NUMERIC(14, 2),
  salary_max NUMERIC(14, 2),
  currency_code CHAR(3),
  application_deadline DATE,
  status opportunity_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT career_opportunity_title_nonempty_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT career_opportunity_description_nonempty_ck CHECK (length(btrim(description)) > 0),
  CONSTRAINT career_opportunity_salary_ck CHECK (
    (salary_min IS NULL OR salary_min >= 0) AND
    (salary_max IS NULL OR salary_max >= 0) AND
    (salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min)
  ),
  CONSTRAINT career_opportunity_currency_ck CHECK (
    currency_code IS NULL OR currency_code ~ '^[A-Z]{3}$'
  )
);

CREATE INDEX career_opportunities_listing_idx
  ON career_opportunities (kind, status, application_deadline);
CREATE INDEX career_opportunities_employer_idx
  ON career_opportunities (employer_organization_id, status);

CREATE TABLE employment_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  career_opportunity_id UUID NOT NULL REFERENCES career_opportunities (id) ON DELETE RESTRICT,
  applicant_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  resume_file_id UUID REFERENCES file_metadata (id) ON DELETE RESTRICT,
  cover_letter TEXT,
  status application_status NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT employment_application_submission_ck CHECK (
    status IN ('draft', 'withdrawn') OR submitted_at IS NOT NULL
  ),
  UNIQUE (career_opportunity_id, applicant_user_id)
);

CREATE INDEX employment_applications_applicant_status_idx
  ON employment_applications (applicant_user_id, status, created_at DESC);
