-- SAFEHER PostgreSQL foundation types.
-- Neon PostgreSQL 13+ provides gen_random_uuid() in core, so no extension is
-- required for UUID generation.

CREATE TYPE account_status AS ENUM (
  'pending',
  'active',
  'suspended',
  'disabled'
);

CREATE TYPE university_status AS ENUM ('active', 'inactive');

CREATE TYPE admin_assignment_status AS ENUM (
  'invited',
  'active',
  'revoked',
  'replaced'
);

CREATE TYPE collaboration_status AS ENUM (
  'pending',
  'accepted',
  'declined',
  'more_information',
  'withdrawn',
  'cancelled',
  'ended'
);

CREATE TYPE collaboration_initiator AS ENUM ('mentor', 'university_admin');

CREATE TYPE learning_content_status AS ENUM (
  'draft',
  'pending',
  'approved',
  'rejected',
  'revision',
  'published',
  'archived'
);

CREATE TYPE enrollment_status AS ENUM (
  'enrolled',
  'completed',
  'withdrawn'
);

CREATE TYPE mentorship_session_status AS ENUM (
  'scheduled',
  'completed',
  'cancelled',
  'no_show'
);

CREATE TYPE community_visibility AS ENUM ('public', 'private', 'university');
CREATE TYPE community_member_status AS ENUM ('pending', 'active', 'left', 'banned');
CREATE TYPE community_member_role AS ENUM ('member', 'moderator');
CREATE TYPE reaction_kind AS ENUM ('like', 'support', 'celebrate', 'insightful');
CREATE TYPE event_status AS ENUM ('draft', 'published', 'cancelled', 'completed');
CREATE TYPE event_registration_status AS ENUM (
  'registered',
  'waitlisted',
  'cancelled',
  'attended',
  'no_show'
);

CREATE TYPE scholarship_kind AS ENUM ('scholarship', 'fellowship');
CREATE TYPE funding_kind AS ENUM ('full', 'partial', 'stipend', 'other');
CREATE TYPE opportunity_kind AS ENUM ('internship', 'job');
CREATE TYPE opportunity_status AS ENUM ('draft', 'published', 'paused', 'closed', 'archived');
CREATE TYPE application_status AS ENUM (
  'draft',
  'submitted',
  'under_review',
  'shortlisted',
  'accepted',
  'rejected',
  'withdrawn'
);

CREATE TYPE innovation_project_status AS ENUM (
  'idea',
  'in_progress',
  'submitted',
  'funded',
  'completed',
  'archived'
);

CREATE TYPE competition_status AS ENUM ('draft', 'open', 'closed', 'judging', 'completed', 'cancelled');

CREATE TYPE protection_case_status AS ENUM (
  'new',
  'under_review',
  'in_progress',
  'resolved',
  'closed'
);

CREATE TYPE protection_priority AS ENUM ('normal', 'high', 'urgent');
CREATE TYPE sos_alert_status AS ENUM ('open', 'acknowledged', 'resolved', 'cancelled');
CREATE TYPE case_assignment_status AS ENUM ('active', 'completed', 'revoked');
CREATE TYPE case_update_visibility AS ENUM ('internal', 'reporter');
CREATE TYPE referral_status AS ENUM ('offered', 'accepted', 'declined', 'completed', 'cancelled');

CREATE TYPE training_status AS ENUM ('draft', 'published', 'closed', 'archived');
CREATE TYPE training_enrollment_status AS ENUM (
  'enrolled',
  'completed',
  'withdrawn',
  'waitlisted'
);
CREATE TYPE certificate_status AS ENUM ('issued', 'revoked');

CREATE TYPE file_visibility AS ENUM ('private', 'shared', 'public', 'confidential');
CREATE TYPE conversation_kind AS ENUM ('direct', 'group', 'collaboration');
CREATE TYPE content_report_status AS ENUM ('open', 'under_review', 'actioned', 'dismissed');
CREATE TYPE notification_category AS ENUM (
  'account',
  'academic',
  'community',
  'opportunity',
  'collaboration',
  'protection',
  'career',
  'system'
);
