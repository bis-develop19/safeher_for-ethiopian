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

## Manual Neon SQL Editor order

Apply the files, in order, to a new/empty SAFEHER schema:

1. `schema/001_foundation.sql`
2. `schema/002_identity_and_access.sql`
3. `schema/003_universities_and_collaboration.sql`
4. `schema/004_academic_excellence.sql`
5. `schema/005_community.sql`
6. `schema/006_scholarships_and_opportunities.sql`
7. `schema/007_innovation.sql`
8. `schema/008_protection_and_support.sql`
9. `schema/009_empowerment_and_careers.sql`
10. `schema/010_communication_and_admin.sql`
11. `schema/011_security_policies.sql`

In Neon SQL Editor, select the intended database/schema, paste one file at a
time in the listed order, and inspect the result before continuing. These files
are not idempotent migrations: do not rerun a partially applied file or apply
them to a database that already contains these objects. Stop on the first
error; inspect the database state and get a reviewed recovery plan rather than
blindly continuing.

`gen_random_uuid()` is provided by PostgreSQL 13+ and Neon; this package does
not require `CREATE EXTENSION`. `001_foundation.sql` defines shared enum types.
The SQL package intentionally contains no seed data. Role definitions,
permissions, the first Main Admin bootstrap, and application-specific grants
need a separately reviewed provisioning procedure before the application can
authenticate users or authorize requests.

## Important before any later execution

- This package is for review only. **No SQL has been run** as part of its
  preparation. Separate explicit authorization is required before execution.
- Read the open design decisions in `documentation/database-design.md` and the
  operational requirements in `documentation/security.md`.
- The existing backend connection setup does not yet set the transaction-local
  identity context needed by the RLS policies. Do not rely on these policies
  until the backend authentication, transaction handling, non-owner database
  role, and permission provisioning are implemented and tested.
- Do not put Neon credentials, JWT secrets, password reset tokens, raw session
  tokens, or signed object-storage URLs in this package or in database rows.
- Never send case narratives, evidence object keys, or signed file URLs to
  ordinary analytics or audit payloads.
