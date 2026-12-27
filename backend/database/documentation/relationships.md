# SAFEHER relationship map

The SQL schema is authoritative for exact column names, data types, nullability,
defaults, constraints, and indexes. This guide describes the main cardinalities
and ownership relationships; it is not an executable migration.

## Identity and administration

- `users` is the canonical person/account row. `mentors.user_id` and
  `admins.user_id` are one-to-one profile keys referencing `users`.
- `roles` and `permissions` are vocabulary tables. `role_permissions` is
  many-to-many; `user_roles` assigns one role to a user, records who granted
  it, and preserves revocation history. A composite `(role_id, role_code)`
  foreign key prevents role-code/id mismatch.
- `admin_assignments` links a University Admin (`admins`) to exactly one
  `universities` row per active assignment and records the appointing Main
  Admin (`users`). A partial unique index allows at most one active assignee
  per university and one active university assignment per Admin.
- `mentor_collaboration_requests` links one `mentors` profile to one
  `universities` row and identifies the initiating user/role. It has a
  one-to-many `collaboration_history_events` trail.
- `authentication_sessions`, `password_reset_tokens`, and
  `email_verification_tokens` belong to one user. Only token hashes are
  persisted.

## Academic Excellence

- `courses` belongs to one mentor profile and may optionally be scoped to a
  university and collaboration request. `course_subjects` joins courses and
  subjects many-to-many.
- `tutorials` belongs to one course and has a unique sequence number within it.
  `learning_materials` belongs to a course and optionally to one of that
  course's tutorials; it references file metadata.
- `tutorial_enrollments` links one learner and tutorial; uniqueness prevents
  duplicate enrollment. `student_learning_progress` links a learner to a
  tutorial with one row per pair.
- `mentorship_sessions` links a mentor and learner, optionally to a
  collaboration request. `reviews` belongs to one reviewer and targets exactly
  one mentor or course.

## Community

- `communities` is optionally scoped to a university and has one creator.
  `community_members` joins users and communities with one membership row per
  pair.
- `posts` belong to a community and author. `comments` belong to a post and
  author. `reactions` belong to exactly one post or comment and one user.
- `events` belong to at least one community or university. `event_registrations`
  links a user to an event once.

## Scholarships and opportunities

- `organizations` is the common provider/employer identity. `employers` is a
  one-to-one subtype, and career opportunities reference that subtype.
- `scholarships` belong to a provider organization. Eligibility requirements
  and scholarship applications are one-to-many from scholarship; each
  application belongs to one applicant. `application_documents` links
  application records to file metadata.
- `career_opportunities` distinguishes internships and jobs with `kind`.
  `employment_applications` links one user to one opportunity and may reference
  a resume file.

## Innovation

- `innovation_projects` belongs to an owner and may be university-scoped.
  `startup_ideas` is a one-to-one project extension.
- `project_members` links users to projects, one row per pair.
- `competitions` owns `competition_entries`; each entry references one project
  and submitting user.
- `funding_opportunities` belongs to a provider organization.
  `funding_applications` links an opportunity, project, and applicant.

## Protection and support

- The separate `protection` schema keeps sensitive case records away from
  ordinary feature tables.
- `protection.protection_cases` contains routing/status metadata and may link
  to a reporter and university. One-to-one `protection_case_details` stores the
  narrative separately.
- `protection.case_assignments`, `case_updates`, and `referrals` are
  case-scoped. Referrals also reference a support service.
- `protection.sos_alerts` may link to the requester and a case. Coordinates are
  optional and require an explicit `location_shared_at` timestamp.
- `protection.confidential_evidence_metadata` links a case to private
  `file_metadata`; it stores no evidence bytes.

## Empowerment and careers

- `training_programs` may be scoped to a university and provider organization.
  `training_enrollments` links programs to learners.
- `skills` and `user_skills` form a many-to-many user/skill relation, with
  optional verifier.
- `certificates` belongs to a recipient and may identify a training enrollment
  and private file metadata.
- `career_profiles` is one-to-one with a user and may reference a resume file.

## Communication and administration

- `conversations` may refer to a collaboration request. `conversation_participants`
  links users to conversations; `messages` belongs to a conversation and sender
  and may reference one attachment file.
- `notifications` belongs to one recipient.
- `content_reports` belongs to one reporter and targets exactly one post,
  comment, or message.
- `audit_logs` is append-only and may link an actor and university. Its
  `target_type`/`target_id` pair is intentionally polymorphic and therefore has
  no target foreign key.
- `system_settings` stores typed-as-JSONB setting values; values must not
  contain secrets. `file_metadata` represents private-storage metadata, not
  file content.

## Delete behavior

Most identity, application, and administrative records use `RESTRICT` to
preserve history and avoid cascading account deletion into business records.
`CASCADE` is limited to dependent children such as join records, tutorial
materials, comments/reactions, and application-document links. User references
in long-lived audit records use `SET NULL`; this is not a full anonymization or
retention policy.
