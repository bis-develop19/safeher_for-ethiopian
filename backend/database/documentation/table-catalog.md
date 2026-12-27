# SAFEHER table catalog

The numbered DDL files are authoritative for complete column definitions,
PostgreSQL types, nullability, defaults, primary/foreign keys, `CHECK` and
`UNIQUE` constraints, indexes, and delete behavior. This catalog is the module
inventory with each table's principal key relationships.

## Identity and access — `002_identity_and_access.sql`

| Table | Principal relationships and purpose |
|---|---|
| `users` | Canonical account; unique case-insensitive email; role-neutral profile/authentication fields. |
| `roles` | Unique role code and display metadata. |
| `permissions` | Unique permission code. |
| `role_permissions` | Join table for role-to-permission grants. |
| `user_roles` | User-to-role assignment and revocation history; unique active Main Admin partial index is defined here. |
| `mentors` | One-to-one profile with the user's `mentor` role assignment. |
| `admins` | One-to-one profile with the user's `main_admin` or `university_admin` role assignment. |
| `authentication_sessions` | User-owned session token hashes, expiry, revocation. |
| `password_reset_tokens` | User-owned one-time reset token hashes and expiry. |
| `email_verification_tokens` | User-owned verification token hashes and expiry. |
| `file_metadata` | Private-storage object metadata and optional owning user; no file bytes or signed URLs. |

## Universities and collaboration — `003_universities_and_collaboration.sql`

| Table | Principal relationships and purpose |
|---|---|
| `universities` | University/institution record with unique normalized code/name. |
| `admin_assignments` | University Admin, university, and assigning Main Admin; partial unique indexes enforce one active assignment per university and per admin. |
| `mentor_collaboration_requests` | Mentor-to-university request, initiator role and workflow status. |
| `collaboration_history_events` | Append-style status/action history for one collaboration request. |

## Academic Excellence — `004_academic_excellence.sql`

| Table | Principal relationships and purpose |
|---|---|
| `subjects` | Normalized subject names. |
| `courses` | Mentor-owned course, optional university and collaboration. |
| `course_subjects` | Course-to-subject many-to-many join. |
| `tutorials` | Ordered lessons within a course. |
| `learning_materials` | Course/tutorial file references and review status. |
| `tutorial_enrollments` | Learner-to-tutorial enrollment. |
| `mentorship_sessions` | Scheduled mentor/learner meeting; optional collaboration link. |
| `student_learning_progress` | Learner progress per tutorial. |
| `reviews` | Review by a user targeting exactly one mentor or course. |

## Community — `005_community.sql`

| Table | Principal relationships and purpose |
|---|---|
| `communities` | Created community with public/private/university visibility. |
| `community_members` | User membership per community and membership state. |
| `posts` | Author's post within a community. |
| `comments` | Author's comment on a post. |
| `reactions` | User reaction to exactly one post or comment. |
| `events` | Community and/or university event with schedule and capacity. |
| `event_registrations` | One user's registration per event. |

## Scholarships and opportunities — `006_scholarships_and_opportunities.sql`

| Table | Principal relationships and purpose |
|---|---|
| `organizations` | Provider, employer, partner, or other organization. |
| `employers` | Employer-specific one-to-one organization extension. |
| `scholarships` | Scholarship/fellowship offered by an organization. |
| `scholarship_eligibility_requirements` | Coded criteria belonging to a scholarship. |
| `scholarship_applications` | Applicant's application to one scholarship. |
| `application_documents` | Scholarship-application-to-file links. |
| `career_opportunities` | Internship/job listing from one employer. |
| `employment_applications` | User's application to one career opportunity, optional resume. |

## Innovation — `007_innovation.sql`

| Table | Principal relationships and purpose |
|---|---|
| `innovation_projects` | User-owned, optionally university-scoped project. |
| `startup_ideas` | Optional one-to-one business-idea extension of a project. |
| `project_members` | User membership in a project. |
| `competitions` | Competition listing and organizer. |
| `competition_entries` | Project submission to a competition, with submitter and review state. |
| `funding_opportunities` | Funding offer from a provider organization. |
| `funding_applications` | Applicant/project submission to a funding opportunity. |

## Protection and support — `008_protection_and_support.sql`

| Table | Principal relationships and purpose |
|---|---|
| `protection.protection_cases` | Reporter/university/status/priority routing metadata. |
| `protection.protection_case_details` | One-to-one confidential case narrative. |
| `protection.sos_alerts` | SOS event, optional user/case and consented coordinate pair. |
| `protection.case_assignments` | Staff assignment history per case. |
| `protection.support_services` | Support-service directory. |
| `protection.case_updates` | Case progress updates with internal/reporter visibility. |
| `protection.referrals` | Case referral to a support service. |
| `protection.confidential_evidence_metadata` | Case-to-private-file evidence reference and retention date. |

## Empowerment and careers — `009_empowerment_and_careers.sql`

| Table | Principal relationships and purpose |
|---|---|
| `training_programs` | Training program, optional organization/university provider. |
| `training_enrollments` | Learner's program enrollment. |
| `skills` | Normalized skill names. |
| `user_skills` | User-to-skill link, proficiency and optional verification. |
| `certificates` | Issued certificate for a recipient, optional enrollment/file. |
| `career_profiles` | One-to-one career profile and optional resume file. |

## Communication and administration — `010_communication_and_admin.sql`

| Table | Principal relationships and purpose |
|---|---|
| `conversations` | Direct/group/collaboration conversation; optional collaboration link. |
| `conversation_participants` | User membership in a conversation. |
| `messages` | Sender's message in one conversation, optional file attachment. |
| `notifications` | Notification owned by one recipient. |
| `content_reports` | Reporter and exactly one reported post, comment, or message. |
| `audit_logs` | Append-only actor/action/target audit record; polymorphic target. |
| `system_settings` | Unique setting key with object/value JSONB and update metadata. |

## Security package — `011_security_policies.sql`

The security file adds authorization helper functions, admin-assignment
validation, timestamp/audit triggers, and RLS policies. It creates no tables.
See [Security model](security.md) for trusted transaction context, role/grant
requirements, RLS scope, and deployment blockers.
