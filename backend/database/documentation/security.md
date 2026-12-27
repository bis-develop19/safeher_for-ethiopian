# SAFEHER database security model

## Status and boundary

The initial schema baseline is applied to the configured Neon database. The
backend migration runner manages later, reviewed migrations and does not
reapply the non-idempotent baseline. SQL constraints and RLS are defense in
depth; they do not replace backend authorization.

## Identity and trusted authorization

- `users` is the only login identity table. Passwords are stored in
  `password_hash`, checked against a bcrypt hash format; bcrypt hashing and
  verification remain backend responsibilities. Plaintext passwords are never
  persisted.
- Authentication sessions store 32-byte token hashes, not bearer tokens.
  Password-reset and email-verification tables are reserved for future flows;
  those flows are not implemented. Session expiry, revocation, and rate limits
  are enforced by the backend.
- Public registration is restricted by row policies to a new active account
  with no verified email or university affiliation and a `user` role
  assignment. The backend sets identity context and never accepts `role_code`,
  user ID, or scope as authorization input from the browser. Email verification
  is not configured.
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

The API uses the non-login `safeher_api` role, which is not a schema/table
owner, superuser, or `BYPASSRLS`. Each pooled connection explicitly sets this
role. The Neon login is used only to establish that role and run migrations;
it must never be exposed to a browser/client.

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
  malware-scan uploads before accepting sensitive documents; the current
  backend validates file signatures and sizes but does not run malware scanning.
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

## Remaining production work

1. Review all RLS policies and permissions against feature APIs not yet
   implemented, especially moderation, applications/reviewers, and anonymous
   protection intake.
2. Add email-verification delivery before treating email addresses as verified;
   the registration flow deliberately leaves `email_verified_at` unset.
3. Add malware scanning plus approved privacy, retention, consent, breach
   handling, and recovery procedures.
4. Exercise remaining policies under the exact production role, including
   cross-university and protection-data denial cases, before deploying those
   feature APIs.
