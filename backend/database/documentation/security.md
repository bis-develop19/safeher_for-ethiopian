# SAFEHER database security model

## Status and boundary

This is a schema proposal only. No SQL was executed and no connection to Neon
was made. SQL constraints and RLS are defense in depth; they do not implement
authentication, issue tokens, send email, validate uploaded files, or replace
backend authorization.

## Identity and trusted authorization

- `users` is the only login identity table. Passwords are stored in
  `password_hash`, checked against a bcrypt hash format; bcrypt hashing and
  verification remain backend responsibilities. Plaintext passwords are never
  persisted.
- Session/reset/verification tables store 32-byte token hashes, not bearer
  tokens. The backend must generate cryptographically random tokens, compare
  hashes safely, enforce expiry/one-time consumption, revoke sessions, and
  rate-limit issuance/verification.
- Public registration is restricted by row policies to a new pending user and
  a `user` role assignment. The app must set identity context from its trusted
  authentication layer and must never accept `role_code`, user ID, or scope as
  authorization input from the browser.
- Mentor/Admin creation and role grants require a separate trusted
  provisioning workflow. The SQL has no seed role/permission rows or default
  credentials.
- One active Main Admin is enforced by partial unique index
  `user_roles_single_active_main_admin_uq`. The `admin_assignments` trigger
  requires an active Main Admin as assigner. A Main Admin assignment is
  global; University Admin assignments are limited by unique active
  university/user indexes. Appointing, replacing, suspending, or revoking
  admins still requires validated backend workflows.

## University isolation

RLS helper `safeher_private.can_manage_university()` derives management scope
from an active Main Admin role or an active `admin_assignments` row. It does
not trust a request's `university_id`. Policies apply this check to university
records, collaboration requests, courses, communities, events, and training
programs. `can_access_university()` additionally recognizes the user's
`users.university_id` profile association; it is not a substitute for verified
affiliation. Only trusted backend operations should assign/update that field.

University Admins cannot appoint other Admins under the policies; the
assignment trigger also checks the assigner's role. An authorized Main Admin
is the only supported appointment path. Per-university unique indexes protect
the single active assignment rule even during concurrent writes.

## RLS and backend authorization are different

- **Database constraints** enforce facts such as unique active Main Admin,
  foreign keys, valid states, one active University Admin per university,
  and nonnegative values. They run even when a backend request contains a bug.
- **Row-level security** filters/limits rows for the current database
  transaction. The API must set `safeher.user_id` transaction-locally after
  authenticating the user. For anonymous protection intake, the trusted API
  must also set `safeher.protection_intake` and the preselected
  `safeher.protection_case_id` in the same transaction. These settings must
  never come from request parameters.
- **Backend authorization** validates the requested action, ownership,
  tenant/university scope, state transition, role and permission, consent, and
  business rules before issuing SQL. A `user_id` or `university_id` supplied
  by a client is data, not proof of authority.

Use one checked-out `pg` client and an explicit transaction for the complete
request unit: `BEGIN`, parameterized transaction-local `set_config`, all
queries, then `COMMIT`/`ROLLBACK`. Do not use pooled `pool.query()` for one
part of the transaction and a different connection for another. Always reset
or end the transaction before returning a client to the pool. Without a trusted
context, RLS helpers should fail closed.

The API database principal must be a dedicated least-privilege role that is not
the schema/table owner, superuser, or `BYPASSRLS`. Do not grant browser/client
direct database access. Table/sequence/function grants and a restricted API
role are intentionally left for a separately reviewed deployment/provisioning
step because role management on Neon is environment-specific.

RLS is enabled for every schema table in `011_security_policies.sql`; `FORCE
ROW LEVEL SECURITY` is applied to the tables whose helper paths do not require
owner bypass. Some lookup/identity and membership tables intentionally do not
force RLS because `SECURITY DEFINER` authorization helpers must read them
without recursive policy evaluation. Their function owner and table ownership
must therefore be reviewed together. The backend must authorize all tables
and joins, and deployment grants must not allow bypass. Review each future
table/column addition for tenant scope and add policy coverage before granting
access.

## Protection and SOS data

- Protection data is placed in schema `protection`. Case routing metadata and
  narratives are separate; evidence metadata stores only references to private
  objects.
- Case narrative read/update policies require reporter ownership or explicit
  staff permissions/active assignment. University assignment alone does not
  grant case access. SOS coordinates require both coordinates and a
  `location_shared_at` value.
- Anonymous intake requires a backend-generated case UUID and
  transaction-local intake context matching that ID; arbitrary anonymous
  inserts are not allowed by the policy. There is no anonymous case read
  policy.
- Signed object-storage URLs must be short-lived and issued only after checking
  the related case permission. Never log evidence object keys, narrative text,
  precise coordinates, or signed URLs.
- Limit access to protection tables and functions to dedicated backend roles;
  use encryption, access monitoring, retention/deletion rules, and incident
  response procedures at deployment level. Do not copy case details into
  general audit JSONB, reports, analytics, or AI inputs.

## Other safeguards

- File bytes live in private object storage. Validate content type/size and
  malware-scan uploads in the backend; metadata alone does not make an object
  safe or private.
- Audit rows are immutable to ordinary DML by trigger and their RLS policy
  restricts reads. Keep metadata minimal and never include secrets or case
  details. Database owners can alter triggers, so administrative access must
  be tightly controlled.
- Public opportunity/community content is separate from application
  documents, private messages, resumes, and protection evidence. A public
  object key is not itself a safe public download mechanism.
- Use parameterized SQL, explicit transactions, bounded pool size, TLS, secret
  rotation, backups, and monitoring. Keep credentials and JWT secrets in
  environment/secret-management systems, not SQL or JSONB settings.

## Deployment blockers before production use

1. Implement authentication/session checks and server-derived transaction
   context; the current backend does not do this.
2. Decide and provision non-owner Neon API/reporting roles and grants, including
   execute rights for RLS helpers and no `BYPASSRLS`.
3. Review all RLS policies and permissions against actual endpoints, especially
   moderation, applications/reviewers, user profile updates, and anonymous
   protection intake.
4. Define and seed role/permission codes via an approved controlled process.
5. Add privacy/retention, consent, breach handling, file-storage, and
   recovery/bootstrap procedures.
6. Exercise policies under the exact production role and test both allowed and
   denied cross-university and protection-data scenarios before deploying.
