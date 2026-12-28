# SAFEHER backend

Fastify API using the existing Neon PostgreSQL schema and private Cloudinary
assets. Work is confined to this backend; frontend apps are not modified.

## Setup

1. Copy `.env.example` to `.env` and configure Neon, JWT, Cloudinary, and
   frontend `CORS_ORIGIN` values. Never commit `.env`.
2. Run `npm ci`.
3. Run `npm run migrate`. It verifies the already-applied, non-idempotent
   `database/schema/001`–`011` baseline before applying versioned migrations.
   The Neon login must be allowed to create a restricted role and grant it to
   itself. API pool connections use `SET ROLE safeher_api` and transaction-local
   `safeher.user_id` context.
4. Provision the first Main Admin once, using a secure environment in which
   `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME`, and
   `BOOTSTRAP_ADMIN_PASSWORD` are set, then run `npm run bootstrap-admin`.
   These values are never accepted by public registration.
5. Run `npm start`.

The initial Main Admin has not been provisioned in the current database. Set
the bootstrap account email, name, and password in ignored local environment
variables before running the one-time bootstrap command.

Public registrations create active `user` accounts and immediately return a
short-lived bearer token. Email verification is not configured; registered
accounts keep `email_verified_at` unset. Mentors and University Admins are
provisioned by an authenticated Main Admin. There is no public admin or mentor
registration route.

## API

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/health` | Public |
| GET | `/api/health/database` | Public readiness check |
| POST | `/api/auth/register` | Public; creates a User only |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Bearer token |
| GET | `/api/auth/me` | Bearer token |
| GET/PATCH | `/api/users/me` | Bearer token |
| GET/PATCH | `/api/mentors/me` | Mentor |
| POST | `/api/admin/mentors` | Main Admin |
| POST | `/api/admin/university-admins` | Main Admin; active university required |
| POST | `/api/files/profile` | Bearer token; private profile image |
| POST | `/api/files/documents` | Bearer token; private PDF/image |
| GET | `/api/files/:id/download` | Owner or authorized file manager |

Passwords require at least 12 characters and are bcrypt-hashed (12 rounds);
passwords above 72 UTF-8 bytes are rejected. Access tokens are HS256 JWTs with
15-minute expiry, and only their SHA-256 hashes are stored in Neon. Logout
revokes the matching database session. Auth and upload endpoints are
rate-limited. Uploads are capped at 10 MB, checked by file signature, stored as
authenticated Cloudinary assets, and recorded in `file_metadata`. Download
URLs are signed and expire after five minutes.

## Verification

- `npm test` runs unit tests and skips the destructive-to-data integration
  suite unless explicitly enabled.
- In PowerShell, set `$env:SAFEHER_TEST_MAIN_ADMIN_PASSWORD` to the provisioned
  Main Admin password, then set `$env:SAFEHER_ALLOW_DATABASE_TESTS='true'` and
  run `npm run test:integration`. It tests against the existing single Main
  Admin and cleans up only its own temporary user/university records and
  uploaded assets; it never creates or removes an administrator.
- `npm run test:database` checks the Neon connection under `safeher_api`.
- `npm run test:cloudinary` checks Cloudinary credentials without printing
  them.
- `postman/SAFEHER.postman_collection.json` contains the API requests and
  token-variable scripts.
