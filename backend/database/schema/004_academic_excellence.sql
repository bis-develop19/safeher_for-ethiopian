CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT subjects_name_nonempty_ck CHECK (length(btrim(name)) > 0)
);

CREATE UNIQUE INDEX subjects_name_ci_uq ON subjects (lower(name));

CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_user_id UUID NOT NULL REFERENCES mentors (user_id) ON DELETE RESTRICT,
  university_id UUID REFERENCES universities (id) ON DELETE RESTRICT,
  collaboration_request_id UUID
    REFERENCES mentor_collaboration_requests (id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  level TEXT,
  duration_minutes INTEGER,
  status learning_content_status NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  reviewed_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT courses_title_nonempty_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT courses_description_nonempty_ck CHECK (length(btrim(description)) > 0),
  CONSTRAINT courses_duration_ck CHECK (duration_minutes IS NULL OR duration_minutes > 0)
);

CREATE INDEX courses_university_status_idx ON courses (university_id, status);
CREATE INDEX courses_mentor_status_idx ON courses (mentor_user_id, status);

CREATE TABLE course_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects (id) ON DELETE RESTRICT,
  UNIQUE (course_id, subject_id)
);

CREATE INDEX course_subjects_subject_idx ON course_subjects (subject_id, course_id);

CREATE TABLE tutorials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  sequence_number INTEGER NOT NULL,
  duration_minutes INTEGER,
  status learning_content_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tutorials_sequence_positive_ck CHECK (sequence_number > 0),
  CONSTRAINT tutorials_duration_ck CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  CONSTRAINT tutorials_title_nonempty_ck CHECK (length(btrim(title)) > 0),
  UNIQUE (course_id, sequence_number),
  UNIQUE (id, course_id)
);

CREATE INDEX tutorials_course_status_idx ON tutorials (course_id, status, sequence_number);

CREATE TABLE learning_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  tutorial_id UUID,
  file_id UUID NOT NULL REFERENCES file_metadata (id) ON DELETE RESTRICT,
  uploaded_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT,
  status learning_content_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tutorial_id, course_id) REFERENCES tutorials (id, course_id) ON DELETE CASCADE,
  CONSTRAINT learning_materials_title_nonempty_ck CHECK (length(btrim(title)) > 0)
);

CREATE INDEX learning_materials_course_status_idx ON learning_materials (course_id, status);
CREATE INDEX learning_materials_tutorial_idx ON learning_materials (tutorial_id);

CREATE TABLE tutorial_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutorial_id UUID NOT NULL REFERENCES tutorials (id) ON DELETE RESTRICT,
  learner_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status enrollment_status NOT NULL DEFAULT 'enrolled',
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tutorial_enrollment_completion_ck CHECK (
    status <> 'completed' OR completed_at IS NOT NULL
  ),
  UNIQUE (tutorial_id, learner_user_id)
);

CREATE INDEX tutorial_enrollments_learner_status_idx
  ON tutorial_enrollments (learner_user_id, status);

CREATE TABLE mentorship_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collaboration_request_id UUID
    REFERENCES mentor_collaboration_requests (id) ON DELETE RESTRICT,
  mentor_user_id UUID NOT NULL REFERENCES mentors (user_id) ON DELETE RESTRICT,
  learner_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  topic TEXT NOT NULL,
  description TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  session_type TEXT NOT NULL DEFAULT 'individual'
    CHECK (session_type IN ('individual', 'group')),
  location_or_link TEXT,
  status mentorship_session_status NOT NULL DEFAULT 'scheduled',
  private_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT mentorship_session_time_ck CHECK (ends_at > starts_at),
  CONSTRAINT mentorship_session_topic_nonempty_ck CHECK (length(btrim(topic)) > 0)
);

CREATE INDEX mentorship_sessions_mentor_start_idx ON mentorship_sessions (mentor_user_id, starts_at);
CREATE INDEX mentorship_sessions_learner_start_idx ON mentorship_sessions (learner_user_id, starts_at);

CREATE TABLE student_learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  tutorial_id UUID NOT NULL REFERENCES tutorials (id) ON DELETE RESTRICT,
  progress_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  last_activity_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT student_progress_percent_ck CHECK (progress_percent BETWEEN 0 AND 100),
  CONSTRAINT student_progress_completion_ck CHECK (
    completed_at IS NULL OR progress_percent = 100
  ),
  UNIQUE (learner_user_id, tutorial_id)
);

CREATE INDEX student_progress_tutorial_idx ON student_learning_progress (tutorial_id, learner_user_id);

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  mentor_user_id UUID REFERENCES mentors (user_id) ON DELETE RESTRICT,
  course_id UUID REFERENCES courses (id) ON DELETE RESTRICT,
  rating SMALLINT NOT NULL,
  review_text TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT reviews_one_target_ck CHECK (
    (mentor_user_id IS NOT NULL AND course_id IS NULL) OR
    (mentor_user_id IS NULL AND course_id IS NOT NULL)
  ),
  CONSTRAINT reviews_rating_ck CHECK (rating BETWEEN 1 AND 5)
);

CREATE UNIQUE INDEX reviews_one_per_mentor_uq
  ON reviews (reviewer_user_id, mentor_user_id) WHERE mentor_user_id IS NOT NULL;
CREATE UNIQUE INDEX reviews_one_per_course_uq
  ON reviews (reviewer_user_id, course_id) WHERE course_id IS NOT NULL;
CREATE INDEX reviews_course_published_idx ON reviews (course_id, created_at DESC) WHERE is_published;
