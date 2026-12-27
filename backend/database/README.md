# SAFEHER database package

This directory is a **proposed PostgreSQL schema package**. It has not been
executed against Neon and does not create seed accounts or role/permission
records. The frontend and backend currently remain demo/foundation code; this
package does not make their screens operational.
Unqualified application tables are created in PostgreSQL's `public` schema;
protection records are isolated in the separate `protection` schema.

## Requirements and design references

- [Database requirements and design](documentation/database-design.md)
- [Relationships](documentation/relationships.md)
- [Security model](documentation/security.md)
- [Table catalog](documentation/table-catalog.md)

## Schema status and migrations

The original schema files `schema/001`–`011` are a non-idempotent baseline.
They must only be applied to a new/empty database after review. The existing
Neon database was inspected and already contains that schema, so the backend
migration runner never reapplies those files.

Subsequent changes belong in `migrations/` and are run with
`npm run migrate` from `backend/`. The runner verifies required baseline
objects, uses a transaction and an advisory lock, and records applied
migrations. It refuses to run against a partial baseline.

The first backend migration seeds role/permission definitions and provisions a
non-login `safeher_api` role. The configured Neon login must be authorized to
create roles, grant membership to that restricted role, and run the migration.
The server sets this role on every pooled connection so RLS is enforced even
when `DATABASE_URL` belongs to a Neon owner role.

`gen_random_uuid()` is provided by PostgreSQL 13+ and Neon; this package does
not require `CREATE EXTENSION`. `001_foundation.sql` defines shared enum types.

## Important

- Read the open design decisions in `documentation/database-design.md` and the
  operational requirements in `documentation/security.md`.
- The first Main Admin is created only by the guarded
  `npm run bootstrap-admin` command; there is no public admin registration.
- Public account registration activates an unverified email account so the
  user can log in immediately. Email delivery and email verification are not
  configured; `email_verified_at` remains null.
- Do not put Neon credentials, JWT secrets, password reset tokens, raw session
  tokens, or signed object-storage URLs in this package or in database rows.
- Never send case narratives, evidence object keys, or signed file URLs to
  ordinary analytics or audit payloads.
