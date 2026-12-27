DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'safeher_api') THEN
    CREATE ROLE safeher_api
      NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;

GRANT safeher_api TO CURRENT_USER;
ALTER ROLE safeher_api SET search_path = pg_catalog, public;

REVOKE ALL ON SCHEMA safeher_private FROM PUBLIC;
GRANT USAGE ON SCHEMA public, safeher_private TO safeher_api;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA safeher_private FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA safeher_private TO safeher_api;

GRANT SELECT ON roles TO safeher_api;
GRANT SELECT, INSERT ON users TO safeher_api;
GRANT UPDATE (full_name, preferred_language, last_login_at, updated_at)
  ON users TO safeher_api;
GRANT SELECT, INSERT ON user_roles TO safeher_api;
GRANT SELECT, INSERT ON authentication_sessions TO safeher_api;
GRANT UPDATE (last_used_at, revoked_at) ON authentication_sessions TO safeher_api;
GRANT SELECT, INSERT ON mentors TO safeher_api;
GRANT UPDATE (expertise, qualifications, experience_years, availability, bio, updated_at)
  ON mentors TO safeher_api;
GRANT SELECT, INSERT ON admins TO safeher_api;
GRANT SELECT, INSERT ON admin_assignments TO safeher_api;
GRANT SELECT ON universities TO safeher_api;
GRANT SELECT, INSERT ON file_metadata TO safeher_api;

ALTER TABLE file_metadata ADD COLUMN IF NOT EXISTS storage_url TEXT;

DROP POLICY users_public_registration_self ON users;
CREATE POLICY users_create_self_or_manager ON users
  FOR INSERT WITH CHECK (
    (
      id = safeher_private.current_user_id()
      AND status = 'active'
      AND email_verified_at IS NULL
      AND deleted_at IS NULL
      AND university_id IS NULL
    )
    OR (
      safeher_private.has_permission('users.manage')
      AND status = 'active'
      AND email_verified_at IS NULL
      AND deleted_at IS NULL
    )
  );

DROP POLICY users_update_manager_only ON users;
CREATE POLICY users_update_self_or_manager ON users
  FOR UPDATE USING (
    id = safeher_private.current_user_id()
    OR safeher_private.has_permission('users.manage')
  )
  WITH CHECK (
    id = safeher_private.current_user_id()
    OR safeher_private.has_permission('users.manage')
  );

CREATE POLICY roles_read_registration_user ON roles
  FOR SELECT USING (code = 'user');

CREATE OR REPLACE FUNCTION safeher_private.login_account(candidate_email TEXT)
RETURNS TABLE (
  user_id UUID,
  password_hash TEXT,
  account_status TEXT,
  role_codes TEXT[],
  full_name TEXT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT
    u.id,
    u.password_hash,
    u.status::TEXT,
    COALESCE(
      array_agg(ur.role_code ORDER BY ur.role_code)
        FILTER (WHERE ur.revoked_at IS NULL),
      ARRAY[]::TEXT[]
    ),
    u.full_name
  FROM public.users AS u
  LEFT JOIN public.user_roles AS ur ON ur.user_id = u.id
  WHERE lower(u.email) = lower(btrim(candidate_email))
    AND u.deleted_at IS NULL
  GROUP BY u.id, u.password_hash, u.status, u.full_name
$function$;

REVOKE ALL ON FUNCTION safeher_private.login_account(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION safeher_private.login_account(TEXT) TO safeher_api;

INSERT INTO roles (code, display_name, description, is_system)
VALUES
  ('user', 'User', 'Standard SAFEHER user', true),
  ('mentor', 'Mentor', 'Verified SAFEHER mentor', true),
  ('main_admin', 'Main Admin', 'Platform-wide administrator', true),
  ('university_admin', 'University Admin', 'Administrator for an assigned university', true)
ON CONFLICT (code) DO UPDATE
SET display_name = EXCLUDED.display_name,
    description = EXCLUDED.description,
    is_system = true,
    updated_at = now();

INSERT INTO permissions (code, description)
VALUES
  ('users.read', 'Read user account profiles'),
  ('users.manage', 'Provision and manage user account profiles'),
  ('users.roles.manage', 'Assign and revoke account roles'),
  ('mentors.read', 'Read mentor profiles'),
  ('mentors.manage', 'Provision and manage mentor profiles'),
  ('admins.manage', 'Provision university administrator profiles'),
  ('files.manage', 'Manage and read uploaded file metadata')
ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles AS r
CROSS JOIN permissions AS p
WHERE r.code = 'main_admin'
  AND p.code IN (
    'users.read',
    'users.manage',
    'users.roles.manage',
    'mentors.read',
    'mentors.manage',
    'admins.manage',
    'files.manage'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;
