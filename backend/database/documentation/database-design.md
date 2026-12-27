# SAFEHER database requirements and design

## Status and scope

This is a forward-looking database proposal for review. The SQL files have not
been executed and no database objects have been created. The repository has no
existing application schema or backend API for these modules.

## Repository requirements report

### Existing project evidence

- The root [README](../../../README.md) describes a frontend-only React,
  TypeScript, Vite, Tailwind monorepo with separate User, Mentor, and Admin
  applications and shared UI, types, localization, and utilities.
- The User app routes include dashboard, Academic Excellence, Empowerment
  Academy, Protect & Support, opportunities, innovation, career, institutions,
  students, mentors, sessions, materials, and settings. The public account
  creation flow is documented as User-only.
- Mentor navigation includes students, courses, lessons, materials,
  assessments, sessions, progress, messages, reviews, profile, notifications,
  and settings. Its example student/course/lesson/material/assessment/session
  records are frontend demonstration data.
- Admin terminology distinguishes Main Admin and University Admin. Main Admin
  sections include universities, University Admins, user/mentor accounts,
  collaborations, scholarships, protection, notifications, analytics,
  audit-log, and settings. University Admin sections include the assigned
  university profile, mentor directory/invitations/requests, collaborations,
  messages, meetings, mentor performance, collaboration reports, and settings.
- Admin collaboration demo states include pending, accepted, declined,
  additional-information, withdrawn, cancelled, and ended. Demo university
  assignment history includes invited, active, inactive, and replaced states.
- The protection UI labels its records as synthetic demonstration data and
  keeps report details and notes in component memory. Its SOS copy explicitly
  says the demo does not contact anyone or send location.
- Admin portal state is held in browser storage; mentor screens use in-memory
  sample state; authentication/session indicators are described by the project
  documentation as demo-only. They are not real authentication or authorization.
- Shared localization currently supports English (`en`), Amharic (`am`),
  Tigrinya (`ti`), Afaan Oromo (`om`), and Somali (`so`). UI wording sometimes
  uses “institution” where the domain model uses “university”.
- The backend currently provides Fastify setup and a `pg.Pool` connectivity
  check only. There are no production feature routes, services, repositories,
  or database schema files in the existing backend.

These observations describe UI and demo behavior only; they are not claims that
the corresponding backend features already exist.

### Proposed requirements

1. Keep one canonical `users` identity per person. Mentor and Admin rows are
   one-to-one profiles; role assignments are separate, auditable rows.
2. Public registration must create a pending `users` record and only the
   `user` role. The backend must hardcode that role; it must never accept role
   grants from the browser.
3. Mentor/Admin onboarding is privileged. Admin assignment records must name an
   active Main Admin as assigner. A University Admin cannot create or appoint
   another Admin.
4. Enforce at most one active Main Admin with a partial unique index. Enforce at
   most one active University Admin per university and at most one active
   university assignment per Admin.
5. Keep University Admin scope in `admin_assignments`; derive access from the
   authenticated identity and active assignment, not a client-supplied
   `university_id`.
6. Represent courses, tutorials, learning materials, enrollments, mentorship,
   and progress with explicit relational keys.
7. Represent communities, memberships, posts/comments/reactions, events, and
   registrations with foreign keys and uniqueness constraints.
8. Use normalized organizations and a shared career-opportunity table for
   internships/jobs; keep scholarship, employment, and funding applications
   separate because their lifecycle and documents differ.
9. Keep protection data in a separate PostgreSQL schema. Separate case-routing
   metadata from the sensitive narrative and evidence metadata; default access
   to deny and apply row-level security.
10. Store file metadata/object references only. Actual file bytes and signed
    URLs belong in private object storage.
11. Use append-only audit events that avoid secret or confidential payloads.
12. Use `TIMESTAMPTZ`, UUIDs, checks, unique indexes, and deliberate FK delete
    behavior. Use JSONB only for extensible scholarship criteria, audit
    metadata, and system-setting values.

## Identity and role model

`users` is the canonical authentication identity. One identity can be associated
with a `mentors` profile, an `admins` profile, or both, without duplicating
email/password records. `user_roles` assigns roles; `roles` and `permissions`
define the authorization vocabulary; `role_permissions` grants permissions.
`admin_assignments` records the University Admin-to-university appointment and
its appointing Main Admin. Profile rows are constrained to matching role
assignments.

The database has a hard one-active-Main-Admin index on `user_roles`. Historic
revoked role rows remain. An Admin profile and role assignment are provisioned
through a trusted workflow, never the public registration endpoint.

## Proposed modules

| Area | Persistent model |
|---|---|
| Identity/access | users, roles, permissions, role_permissions, user_roles, mentors, admins, admin_assignments, sessions, reset/verification tokens |
| Universities/collaboration | universities, mentor_collaboration_requests, collaboration_history_events |
| Academic Excellence | subjects, courses, course_subjects, tutorials, learning_materials, tutorial_enrollments, mentorship_sessions, student_learning_progress, reviews |
| Community | communities, community_members, posts, comments, reactions, events, event_registrations |
| Scholarships/opportunities | organizations, employers, scholarships, eligibility requirements, scholarship applications/documents, career opportunities, employment applications |
| Innovation | innovation_projects, startup_ideas, project_members, competitions/entries, funding opportunities/applications |
| Protection/support | protection cases/details, SOS alerts, case assignments/updates, support services, referrals, confidential evidence metadata |
| Empowerment/careers | training programs/enrollments, skills/user skills, certificates, career profiles |
| Communications/admin | conversations/participants/messages, notifications, content reports, audit logs, system settings, file metadata |

## Design choices and limits

- Internships and jobs share `career_opportunities` with a checked `kind`, so
  application, employer, and lifecycle fields are not duplicated.
- A `scholarship_eligibility_requirements.criteria` JSONB object supports
  structured criteria that vary by award; it is constrained to an object.
- User-selectable locale values match the existing five supported languages.
- UUID generation uses PostgreSQL 13+ core `gen_random_uuid()`; no extension
  installation is needed.
- The schema does not invent student age, gender, identity-document, or
  protected demographic fields. The product should collect only fields needed
  for a specified workflow.
- Application authorization, email delivery, token issuance, content review,
  emergency dispatch, recommendation/AI behavior, and file storage are not
  implemented by this SQL package.

## Open design decisions

1. Which University Admin provisioning state transitions and invitation expiry
   rules are required? The schema retains invited/active/revoked/replaced
   assignment history.
2. Does public user registration require email verification before activation,
   and which registration fields are mandatory?
3. Are public protection submissions anonymous, account-attributed, or both?
   The proposed schema supports either, but anonymous intake needs a tightly
   controlled backend transaction context.
4. Which trained roles may read/update protection cases, and who can receive
   SOS alerts? Permission codes must be approved and seeded before use.
5. What are the official collaboration statuses and transition/decision rules?
   The proposed list follows the observed Admin demo vocabulary.
6. Are courses global, university-scoped, or always attached to an accepted
   mentor collaboration? The schema permits optional university/collaboration
   references; the service must validate ownership and accepted status.
7. Which scholarship, funding, training, and employment eligibility criteria,
   application stages, reviewers, and retention periods are authoritative?
8. May communities be open, university-only, private/invitation-only, or all
   three? The schema includes those visibility classes; moderation workflows
   still need definition.
9. What is the legal retention/deletion policy for inactive accounts,
   applications, protection records, precise SOS coordinates, evidence, and
   audit logs? Soft deletion is limited to users and messages; it is not an
   erasure policy.
10. What bootstrap and recovery controls establish the first Main Admin without
    adding a permanent backdoor or seed credential?
11. Which reporting outputs, time zone/deadline rules, currency conventions,
    and employer/provider verification process are required?
12. What consent, minimization, retention, access, and vendor review rules
    govern future AI processing? No model input/output table is included until
    that policy is approved.
