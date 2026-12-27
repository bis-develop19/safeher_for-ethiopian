-- Migration 014: Authorized university management & active university affiliation on self-registration.
-- Security invariants preserved:
--   1. Public self-registration still requires status = 'active', email_verified_at IS NULL,
--      deleted_at IS NULL, and role_code = 'user' (user_roles_public_user_role_only unchanged).
--   2. Self-registered users may only affiliate with NULL or an existing ACTIVE university
--      (verified both in backend and by RLS here). Inactive/nonexistent universities are denied.
--   3. Regular users cannot UPDATE their university_id (no UPDATE column grant added).
--   4. Universities INSERT is still restricted by RLS universities_create_main to main_admin.
--   5. Universities UPDATE is still restricted by RLS universities_update_scope to can_manage_university(id).
--   6. Mentors and University Admins can still only be provisioned by an active main_admin.

GRANT INSERT, UPDATE ON public.universities TO safeher_api;

DROP POLICY IF EXISTS users_create_self_or_manager ON public.users;
CREATE POLICY users_create_self_or_manager ON public.users
  FOR INSERT WITH CHECK (
    (
      id = safeher_private.current_user_id()
      AND status = 'active'
      AND email_verified_at IS NULL
      AND deleted_at IS NULL
      AND (
        university_id IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.universities AS u
          WHERE u.id = university_id
            AND u.status = 'active'
        )
      )
    )
    OR (
      safeher_private.has_permission('users.manage')
      AND status = 'active'
      AND email_verified_at IS NULL
      AND deleted_at IS NULL
      AND (
        university_id IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.universities AS u
          WHERE u.id = university_id
            AND u.status = 'active'
        )
      )
    )
  );
