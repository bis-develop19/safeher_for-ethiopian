CREATE SCHEMA safeher_private;
REVOKE ALL ON SCHEMA safeher_private FROM PUBLIC;
GRANT USAGE ON SCHEMA safeher_private TO PUBLIC;

-- The API sets this transaction-locally after authenticating the request.
CREATE FUNCTION safeher_private.current_user_id()
RETURNS UUID
LANGUAGE SQL
STABLE
AS $$
  SELECT NULLIF(current_setting('safeher.user_id', true), '')::UUID
$$;

CREATE FUNCTION safeher_private.has_role(requested_role_code TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.users u ON u.id = ur.user_id
    WHERE ur.user_id = safeher_private.current_user_id()
      AND ur.role_code = requested_role_code
      AND ur.revoked_at IS NULL
      AND u.status = 'active'
      AND u.deleted_at IS NULL
  )
$$;

CREATE FUNCTION safeher_private.has_permission(requested_permission_code TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role_id = ur.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    JOIN public.users u ON u.id = ur.user_id
    WHERE ur.user_id = safeher_private.current_user_id()
      AND ur.revoked_at IS NULL
      AND u.status = 'active'
      AND u.deleted_at IS NULL
      AND p.code = requested_permission_code
  )
$$;

CREATE FUNCTION safeher_private.can_manage_university(requested_university_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT requested_university_id IS NOT NULL AND (
    safeher_private.has_role('main_admin')
    OR EXISTS (
      SELECT 1
      FROM public.admin_assignments aa
      JOIN public.users u ON u.id = aa.admin_user_id
      WHERE aa.admin_user_id = safeher_private.current_user_id()
        AND aa.university_id = requested_university_id
        AND aa.status = 'active'
        AND u.status = 'active'
        AND u.deleted_at IS NULL
    )
  )
$$;

CREATE FUNCTION safeher_private.can_access_university(requested_university_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT requested_university_id IS NOT NULL AND (
    safeher_private.can_manage_university(requested_university_id)
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = safeher_private.current_user_id()
        AND u.university_id = requested_university_id
        AND u.status = 'active'
        AND u.deleted_at IS NULL
    )
  )
$$;

CREATE FUNCTION safeher_private.is_community_member(requested_community_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.community_members cm
    WHERE cm.community_id = requested_community_id
      AND cm.user_id = safeher_private.current_user_id()
      AND cm.status = 'active'
  )
$$;

CREATE FUNCTION safeher_private.is_project_member(requested_project_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_members pm
    WHERE pm.project_id = requested_project_id
      AND pm.user_id = safeher_private.current_user_id()
      AND pm.left_at IS NULL
  )
$$;

CREATE FUNCTION safeher_private.can_access_protection_case(requested_case_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, protection
AS $$
  SELECT safeher_private.has_permission('protection.case.read_all')
    OR EXISTS (
      SELECT 1 FROM protection.case_assignments ca
      WHERE ca.case_id = requested_case_id
        AND ca.assignee_user_id = safeher_private.current_user_id()
        AND ca.status = 'active'
    )
$$;

CREATE FUNCTION safeher_private.is_current_protection_intake_case(requested_case_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT current_setting('safeher.protection_intake', true) = 'true'
    AND current_setting('safeher.protection_case_id', true) = requested_case_id::TEXT
    AND safeher_private.current_user_id() IS NULL
$$;

CREATE FUNCTION safeher_private.can_read_evidence_file(requested_file_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, protection
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM protection.confidential_evidence_metadata em
    WHERE em.file_id = requested_file_id
      AND (
        (safeher_private.has_permission('protection.evidence.read')
          AND safeher_private.can_access_protection_case(em.case_id))
        OR EXISTS (
          SELECT 1 FROM protection.case_assignments ca
          WHERE ca.case_id = em.case_id
            AND ca.assignee_user_id = safeher_private.current_user_id()
            AND ca.status = 'active'
        )
      )
  )
$$;

CREATE FUNCTION safeher_private.set_updated_at()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;

CREATE FUNCTION safeher_private.validate_admin_assignment()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.users u ON u.id = ur.user_id
    WHERE ur.user_id = NEW.assigned_by_user_id
      AND ur.role_code = 'main_admin'
      AND ur.revoked_at IS NULL
      AND u.status = 'active'
      AND u.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Only an active Main Admin may appoint a University Admin'
      USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.users u ON u.id = ur.user_id
    WHERE ur.user_id = NEW.admin_user_id
      AND ur.role_code = 'university_admin'
      AND ur.revoked_at IS NULL
      AND u.status = 'active'
      AND u.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'The assigned account must have an active University Admin role'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER admin_assignments_validate_actor
  BEFORE INSERT OR UPDATE OF admin_user_id, assigned_by_user_id, university_id, status
  ON admin_assignments
  FOR EACH ROW EXECUTE FUNCTION safeher_private.validate_admin_assignment();

CREATE FUNCTION safeher_private.prevent_active_university_admin_role_revocation()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF OLD.role_code = 'university_admin'
     AND OLD.revoked_at IS NULL
     AND NEW.revoked_at IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM public.admin_assignments aa
       WHERE aa.admin_user_id = OLD.user_id
         AND aa.status = 'active'
     ) THEN
    RAISE EXCEPTION 'End the active University Admin assignment before revoking its role'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER user_roles_guard_active_admin_assignment
  BEFORE UPDATE OF revoked_at ON user_roles
  FOR EACH ROW EXECUTE FUNCTION safeher_private.prevent_active_university_admin_role_revocation();

CREATE FUNCTION safeher_private.reject_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only'
    USING ERRCODE = '42501';
END
$$;

CREATE TRIGGER audit_logs_append_only
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION safeher_private.reject_audit_log_mutation();

DO $$
DECLARE
  target_table TEXT;
  mutable_tables TEXT[] := ARRAY[
    'users', 'roles', 'mentors', 'admins', 'universities', 'admin_assignments',
    'mentor_collaboration_requests', 'courses', 'subjects', 'tutorials',
    'learning_materials', 'tutorial_enrollments', 'mentorship_sessions',
    'student_learning_progress', 'reviews', 'communities', 'posts', 'comments',
    'events', 'event_registrations', 'organizations', 'employers', 'scholarships',
    'scholarship_applications', 'career_opportunities', 'employment_applications',
    'innovation_projects', 'startup_ideas', 'competitions', 'competition_entries',
    'funding_opportunities', 'funding_applications',
    'protection.protection_cases', 'protection.protection_case_details',
    'protection.support_services', 'protection.referrals', 'training_programs',
    'training_enrollments', 'skills', 'user_skills', 'career_profiles',
    'conversations', 'content_reports', 'system_settings'
  ];
BEGIN
  FOREACH target_table IN ARRAY mutable_tables LOOP
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION safeher_private.set_updated_at()',
      target_table::REGCLASS
    );
  END LOOP;
END
$$;

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY users_read_self_or_manager ON users
  FOR SELECT USING (
    id = safeher_private.current_user_id()
    OR safeher_private.has_permission('users.read')
  );
CREATE POLICY users_public_registration_self ON users
  FOR INSERT WITH CHECK (
    id = safeher_private.current_user_id()
    AND status = 'pending'
    AND email_verified_at IS NULL
    AND deleted_at IS NULL
    AND university_id IS NULL
  );
CREATE POLICY users_update_manager_only ON users
  FOR UPDATE USING (safeher_private.has_permission('users.manage'))
  WITH CHECK (safeher_private.has_permission('users.manage'));

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_read_admin_only ON roles
  FOR SELECT USING (
    safeher_private.has_role('main_admin')
    OR safeher_private.has_permission('users.roles.manage')
  );
CREATE POLICY roles_manage_main_admin ON roles
  FOR ALL USING (safeher_private.has_role('main_admin'))
  WITH CHECK (safeher_private.has_role('main_admin'));

ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY permissions_read_admin_only ON permissions
  FOR SELECT USING (
    safeher_private.has_role('main_admin')
    OR safeher_private.has_permission('users.roles.manage')
  );
CREATE POLICY permissions_manage_main_admin ON permissions
  FOR ALL USING (safeher_private.has_role('main_admin'))
  WITH CHECK (safeher_private.has_role('main_admin'));

ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY role_permissions_read_admin_only ON role_permissions
  FOR SELECT USING (
    safeher_private.has_role('main_admin')
    OR safeher_private.has_permission('users.roles.manage')
  );
CREATE POLICY role_permissions_manage_main_admin ON role_permissions
  FOR ALL USING (safeher_private.has_role('main_admin'))
  WITH CHECK (safeher_private.has_role('main_admin'));

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_roles_read_self_or_manager ON user_roles
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('users.roles.manage')
  );
CREATE POLICY user_roles_public_user_role_only ON user_roles
  FOR INSERT WITH CHECK (
    (user_id = safeher_private.current_user_id() AND role_code = 'user')
    OR safeher_private.has_permission('users.roles.manage')
  );
CREATE POLICY user_roles_manage ON user_roles
  FOR UPDATE USING (safeher_private.has_permission('users.roles.manage'))
  WITH CHECK (safeher_private.has_permission('users.roles.manage'));

ALTER TABLE mentors ENABLE ROW LEVEL SECURITY;
CREATE POLICY mentors_read_self_or_manager ON mentors
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('mentors.read')
  );
CREATE POLICY mentors_create_authorized ON mentors
  FOR INSERT WITH CHECK (
    (user_id = safeher_private.current_user_id() AND safeher_private.has_role('mentor'))
    OR safeher_private.has_permission('mentors.manage')
  );
CREATE POLICY mentors_update_self_or_manager ON mentors
  FOR UPDATE USING (
    user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('mentors.manage')
  )
  WITH CHECK (
    user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('mentors.manage')
  );

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY admins_read_self_or_main ON admins
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR safeher_private.has_role('main_admin')
  );
CREATE POLICY admins_create_main_only ON admins
  FOR INSERT WITH CHECK (safeher_private.has_role('main_admin'));
CREATE POLICY admins_update_main_only ON admins
  FOR UPDATE USING (safeher_private.has_role('main_admin'))
  WITH CHECK (safeher_private.has_role('main_admin'));

ALTER TABLE authentication_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE authentication_sessions FORCE ROW LEVEL SECURITY;
CREATE POLICY authentication_sessions_owner ON authentication_sessions
  FOR ALL USING (user_id = safeher_private.current_user_id())
  WITH CHECK (user_id = safeher_private.current_user_id());

ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens FORCE ROW LEVEL SECURITY;
CREATE POLICY password_reset_tokens_owner ON password_reset_tokens
  FOR ALL USING (user_id = safeher_private.current_user_id())
  WITH CHECK (user_id = safeher_private.current_user_id());

ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_verification_tokens FORCE ROW LEVEL SECURITY;
CREATE POLICY email_verification_tokens_owner ON email_verification_tokens
  FOR ALL USING (user_id = safeher_private.current_user_id())
  WITH CHECK (user_id = safeher_private.current_user_id());

ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE universities FORCE ROW LEVEL SECURITY;
CREATE POLICY universities_read_scope ON universities
  FOR SELECT USING (
    status = 'active' OR safeher_private.can_manage_university(id)
  );
CREATE POLICY universities_create_main ON universities
  FOR INSERT WITH CHECK (safeher_private.has_role('main_admin'));
CREATE POLICY universities_update_scope ON universities
  FOR UPDATE USING (safeher_private.can_manage_university(id))
  WITH CHECK (safeher_private.can_manage_university(id));

ALTER TABLE admin_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_assignments FORCE ROW LEVEL SECURITY;
CREATE POLICY admin_assignments_read_scope ON admin_assignments
  FOR SELECT USING (
    admin_user_id = safeher_private.current_user_id()
    OR safeher_private.has_role('main_admin')
  );
CREATE POLICY admin_assignments_create_main ON admin_assignments
  FOR INSERT WITH CHECK (safeher_private.has_role('main_admin'));
CREATE POLICY admin_assignments_update_main ON admin_assignments
  FOR UPDATE USING (safeher_private.has_role('main_admin'))
  WITH CHECK (safeher_private.has_role('main_admin'));

ALTER TABLE mentor_collaboration_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_collaboration_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY collaboration_read_scope ON mentor_collaboration_requests
  FOR SELECT USING (
    mentor_user_id = safeher_private.current_user_id()
    OR safeher_private.can_manage_university(university_id)
  );
CREATE POLICY collaboration_create_participant ON mentor_collaboration_requests
  FOR INSERT WITH CHECK (
    (initiated_by = 'mentor'
      AND initiated_by_user_id = safeher_private.current_user_id()
      AND safeher_private.has_role('mentor'))
    OR
    (initiated_by = 'university_admin'
      AND initiated_by_user_id = safeher_private.current_user_id()
      AND safeher_private.can_manage_university(university_id)
      AND safeher_private.has_role('university_admin'))
  );
CREATE POLICY collaboration_update_scope ON mentor_collaboration_requests
  FOR UPDATE USING (
    mentor_user_id = safeher_private.current_user_id()
    OR safeher_private.can_manage_university(university_id)
  )
  WITH CHECK (
    mentor_user_id = safeher_private.current_user_id()
    OR safeher_private.can_manage_university(university_id)
  );

ALTER TABLE collaboration_history_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_history_events FORCE ROW LEVEL SECURITY;
CREATE POLICY collaboration_history_read_scope ON collaboration_history_events
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.mentor_collaboration_requests cr
    WHERE cr.id = collaboration_request_id
      AND (cr.mentor_user_id = safeher_private.current_user_id()
        OR safeher_private.can_manage_university(cr.university_id))
  ));
CREATE POLICY collaboration_history_create_scope ON collaboration_history_events
  FOR INSERT WITH CHECK (
    actor_user_id = safeher_private.current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.mentor_collaboration_requests cr
      WHERE cr.id = collaboration_request_id
        AND (cr.mentor_user_id = safeher_private.current_user_id()
          OR safeher_private.can_manage_university(cr.university_id))
    )
  );

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses FORCE ROW LEVEL SECURITY;
CREATE POLICY courses_read_scope ON courses
  FOR SELECT USING (
    status IN ('approved', 'published')
    OR mentor_user_id = safeher_private.current_user_id()
    OR safeher_private.can_manage_university(university_id)
  );
CREATE POLICY courses_create_owner ON courses
  FOR INSERT WITH CHECK (
    mentor_user_id = safeher_private.current_user_id()
    AND safeher_private.has_role('mentor')
  );
CREATE POLICY courses_update_scope ON courses
  FOR UPDATE USING (
    mentor_user_id = safeher_private.current_user_id()
    OR safeher_private.can_manage_university(university_id)
  )
  WITH CHECK (
    mentor_user_id = safeher_private.current_user_id()
    OR safeher_private.can_manage_university(university_id)
  );

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects FORCE ROW LEVEL SECURITY;
CREATE POLICY subjects_read_all ON subjects FOR SELECT USING (true);
CREATE POLICY subjects_manage_privileged ON subjects
  FOR ALL USING (safeher_private.has_permission('academic.subjects.manage'))
  WITH CHECK (safeher_private.has_permission('academic.subjects.manage'));

ALTER TABLE course_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_subjects FORCE ROW LEVEL SECURITY;
CREATE POLICY course_subjects_read_scope ON course_subjects
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = course_id
      AND (c.status IN ('approved', 'published')
        OR c.mentor_user_id = safeher_private.current_user_id()
        OR safeher_private.can_manage_university(c.university_id))
  ));
CREATE POLICY course_subjects_manage_course_owner ON course_subjects
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = course_id
      AND (c.mentor_user_id = safeher_private.current_user_id()
        OR safeher_private.can_manage_university(c.university_id))
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = course_id
      AND (c.mentor_user_id = safeher_private.current_user_id()
        OR safeher_private.can_manage_university(c.university_id))
  ));

ALTER TABLE tutorials ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutorials FORCE ROW LEVEL SECURITY;
CREATE POLICY tutorials_read_scope ON tutorials
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id
        AND (
          (c.status IN ('approved', 'published')
            AND tutorials.status IN ('approved', 'published'))
          OR c.mentor_user_id = safeher_private.current_user_id()
          OR safeher_private.can_manage_university(c.university_id)
        )
    )
  );
CREATE POLICY tutorials_create_course_owner ON tutorials
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id
        AND c.mentor_user_id = safeher_private.current_user_id()
        AND safeher_private.has_role('mentor')
    )
  );
CREATE POLICY tutorials_update_course_owner ON tutorials
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id
        AND (c.mentor_user_id = safeher_private.current_user_id()
          OR safeher_private.can_manage_university(c.university_id))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id
        AND (c.mentor_user_id = safeher_private.current_user_id()
          OR safeher_private.can_manage_university(c.university_id))
    )
  );

ALTER TABLE learning_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_materials FORCE ROW LEVEL SECURITY;
CREATE POLICY learning_materials_read_scope ON learning_materials
  FOR SELECT USING (
    (status IN ('approved', 'published') AND EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id AND c.status IN ('approved', 'published')
    ))
    OR uploaded_by_user_id = safeher_private.current_user_id()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id
        AND safeher_private.can_manage_university(c.university_id)
    )
  );
CREATE POLICY learning_materials_create_course_owner ON learning_materials
  FOR INSERT WITH CHECK (
    uploaded_by_user_id = safeher_private.current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id AND c.mentor_user_id = safeher_private.current_user_id()
    )
  );
CREATE POLICY learning_materials_update_scope ON learning_materials
  FOR UPDATE USING (
    uploaded_by_user_id = safeher_private.current_user_id()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id
        AND safeher_private.can_manage_university(c.university_id)
    )
  )
  WITH CHECK (
    uploaded_by_user_id = safeher_private.current_user_id()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id
        AND safeher_private.can_manage_university(c.university_id)
    )
  );

ALTER TABLE tutorial_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutorial_enrollments FORCE ROW LEVEL SECURITY;
CREATE POLICY tutorial_enrollments_read_scope ON tutorial_enrollments
  FOR SELECT USING (
    learner_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('academic.enrollments.read')
  );
CREATE POLICY tutorial_enrollments_create_self ON tutorial_enrollments
  FOR INSERT WITH CHECK (
    learner_user_id = safeher_private.current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.tutorials t
      JOIN public.courses c ON c.id = t.course_id
      WHERE t.id = tutorial_id
        AND t.status IN ('approved', 'published')
        AND c.status IN ('approved', 'published')
    )
  );

ALTER TABLE student_learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_learning_progress FORCE ROW LEVEL SECURITY;
CREATE POLICY student_progress_read_scope ON student_learning_progress
  FOR SELECT USING (
    learner_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('academic.progress.read')
  );
CREATE POLICY student_progress_write_self ON student_learning_progress
  FOR ALL USING (learner_user_id = safeher_private.current_user_id())
  WITH CHECK (learner_user_id = safeher_private.current_user_id());

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY reviews_read_scope ON reviews
  FOR SELECT USING (
    is_published
    OR reviewer_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('reviews.manage')
  );
CREATE POLICY reviews_create_self ON reviews
  FOR INSERT WITH CHECK (reviewer_user_id = safeher_private.current_user_id());
CREATE POLICY reviews_update_scope ON reviews
  FOR UPDATE USING (
    reviewer_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('reviews.manage')
  )
  WITH CHECK (
    reviewer_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('reviews.manage')
  );

ALTER TABLE mentorship_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentorship_sessions FORCE ROW LEVEL SECURITY;
CREATE POLICY mentorship_sessions_read_participants ON mentorship_sessions
  FOR SELECT USING (
    mentor_user_id = safeher_private.current_user_id()
    OR learner_user_id = safeher_private.current_user_id()
    OR (collaboration_request_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.mentor_collaboration_requests cr
      WHERE cr.id = collaboration_request_id
        AND safeher_private.can_manage_university(cr.university_id)
    ))
  );
CREATE POLICY mentorship_sessions_create_participant ON mentorship_sessions
  FOR INSERT WITH CHECK (
    learner_user_id = safeher_private.current_user_id()
    OR (mentor_user_id = safeher_private.current_user_id()
      AND safeher_private.has_role('mentor'))
  );
CREATE POLICY mentorship_sessions_update_participant ON mentorship_sessions
  FOR UPDATE USING (
    mentor_user_id = safeher_private.current_user_id()
    OR learner_user_id = safeher_private.current_user_id()
  )
  WITH CHECK (
    mentor_user_id = safeher_private.current_user_id()
    OR learner_user_id = safeher_private.current_user_id()
  );

ALTER TABLE communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE communities FORCE ROW LEVEL SECURITY;
CREATE POLICY communities_read_scope ON communities
  FOR SELECT USING (
    (visibility = 'public' AND status = 'active')
    OR created_by_user_id = safeher_private.current_user_id()
    OR safeher_private.is_community_member(id)
    OR (university_id IS NOT NULL
      AND safeher_private.can_access_university(university_id))
  );
CREATE POLICY communities_create_scope ON communities
  FOR INSERT WITH CHECK (
    created_by_user_id = safeher_private.current_user_id()
    AND (university_id IS NULL OR safeher_private.can_manage_university(university_id))
  );
CREATE POLICY communities_update_scope ON communities
  FOR UPDATE USING (
    created_by_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  )
  WITH CHECK (
    created_by_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  );

ALTER TABLE community_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY community_members_read_scope ON community_members
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR safeher_private.is_community_member(community_id)
    OR EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.university_id IS NOT NULL
        AND safeher_private.can_manage_university(c.university_id)
    )
  );
CREATE POLICY community_members_join_self ON community_members
  FOR INSERT WITH CHECK (
    user_id = safeher_private.current_user_id()
    AND member_role = 'member'
    AND EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND c.status = 'active'
        AND (c.visibility = 'public'
          OR (c.university_id IS NOT NULL
            AND safeher_private.can_access_university(c.university_id)))
    )
  );

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts FORCE ROW LEVEL SECURITY;
CREATE POLICY posts_read_scope ON posts
  FOR SELECT USING (
    (status IN ('approved', 'published')
      AND EXISTS (
        SELECT 1 FROM public.communities c
        WHERE c.id = community_id
          AND ((c.visibility = 'public' AND c.status = 'active')
            OR safeher_private.is_community_member(c.id))
      ))
    OR author_user_id = safeher_private.current_user_id()
  );
CREATE POLICY posts_create_member ON posts
  FOR INSERT WITH CHECK (
    author_user_id = safeher_private.current_user_id()
    AND safeher_private.is_community_member(community_id)
  );
CREATE POLICY posts_update_author_or_moderator ON posts
  FOR UPDATE USING (
    author_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('community.moderate')
  )
  WITH CHECK (
    author_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('community.moderate')
  );

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments FORCE ROW LEVEL SECURITY;
CREATE POLICY comments_read_scope ON comments
  FOR SELECT USING (
    (status IN ('approved', 'published') AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND (p.author_user_id = safeher_private.current_user_id()
          OR safeher_private.is_community_member(p.community_id)
          OR EXISTS (
            SELECT 1 FROM public.communities c
            WHERE c.id = p.community_id
              AND c.visibility = 'public' AND c.status = 'active'
          ))
    ))
    OR author_user_id = safeher_private.current_user_id()
  );
CREATE POLICY comments_create_member ON comments
  FOR INSERT WITH CHECK (
    author_user_id = safeher_private.current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id AND safeher_private.is_community_member(p.community_id)
    )
  );
CREATE POLICY comments_update_author_or_moderator ON comments
  FOR UPDATE USING (
    author_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('community.moderate')
  )
  WITH CHECK (
    author_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('community.moderate')
  );

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reactions FORCE ROW LEVEL SECURITY;
CREATE POLICY reactions_read_scope ON reactions
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR (post_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id AND safeher_private.is_community_member(p.community_id)
    ))
    OR (comment_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.comments c
      JOIN public.posts p ON p.id = c.post_id
      WHERE c.id = comment_id AND safeher_private.is_community_member(p.community_id)
    ))
  );
CREATE POLICY reactions_manage_self ON reactions
  FOR ALL USING (user_id = safeher_private.current_user_id())
  WITH CHECK (user_id = safeher_private.current_user_id());

ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE events FORCE ROW LEVEL SECURITY;
CREATE POLICY events_read_scope ON events
  FOR SELECT USING (
    (status = 'published' AND (
      (university_id IS NOT NULL
        AND safeher_private.can_access_university(university_id))
      OR (community_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.communities c
        WHERE c.id = community_id
          AND ((c.visibility = 'public' AND c.status = 'active')
            OR safeher_private.is_community_member(c.id)
            OR (c.university_id IS NOT NULL
              AND safeher_private.can_access_university(c.university_id)))
      ))
    ))
    OR organizer_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  );
CREATE POLICY events_create_scope ON events
  FOR INSERT WITH CHECK (
    organizer_user_id = safeher_private.current_user_id()
    AND (
      (university_id IS NOT NULL
        AND safeher_private.can_manage_university(university_id))
      OR (community_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.communities c
        WHERE c.id = community_id
          AND (c.created_by_user_id = safeher_private.current_user_id()
            OR (c.university_id IS NOT NULL
              AND safeher_private.can_manage_university(c.university_id)))
      ))
    )
  );
CREATE POLICY events_update_scope ON events
  FOR UPDATE USING (
    organizer_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  )
  WITH CHECK (
    organizer_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  );

ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_registrations FORCE ROW LEVEL SECURITY;
CREATE POLICY event_registrations_read_scope ON event_registrations
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id
        AND (e.organizer_user_id = safeher_private.current_user_id()
          OR (e.university_id IS NOT NULL
            AND safeher_private.can_manage_university(e.university_id)))
    )
  );
CREATE POLICY event_registrations_create_self ON event_registrations
  FOR INSERT WITH CHECK (
    user_id = safeher_private.current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.events e WHERE e.id = event_id AND e.status = 'published'
    )
  );
CREATE POLICY event_registrations_cancel_self ON event_registrations
  FOR UPDATE USING (user_id = safeher_private.current_user_id())
  WITH CHECK (
    user_id = safeher_private.current_user_id()
    AND status = 'cancelled'
  );

ALTER TABLE scholarship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarship_applications FORCE ROW LEVEL SECURITY;
CREATE POLICY scholarship_applications_scope ON scholarship_applications
  FOR ALL USING (
    applicant_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('scholarship.application.review')
  )
  WITH CHECK (
    applicant_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('scholarship.application.review')
  );

ALTER TABLE scholarship_eligibility_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarship_eligibility_requirements FORCE ROW LEVEL SECURITY;
CREATE POLICY scholarship_requirements_read_published ON scholarship_eligibility_requirements
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.scholarships s
    WHERE s.id = scholarship_id
      AND (s.status = 'published'
        OR safeher_private.has_permission('scholarships.manage')
        OR safeher_private.has_permission('scholarship.application.review'))
  ));
CREATE POLICY scholarship_requirements_manage ON scholarship_eligibility_requirements
  FOR ALL USING (safeher_private.has_permission('scholarships.manage'))
  WITH CHECK (safeher_private.has_permission('scholarships.manage'));

ALTER TABLE application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_documents FORCE ROW LEVEL SECURITY;
CREATE POLICY application_documents_read_owner_or_reviewer ON application_documents
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.scholarship_applications sa
    WHERE sa.id = scholarship_application_id
      AND (sa.applicant_user_id = safeher_private.current_user_id()
        OR safeher_private.has_permission('scholarship.application.review'))
  ));
CREATE POLICY application_documents_add_to_own_draft ON application_documents
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.scholarship_applications sa
    WHERE sa.id = scholarship_application_id
      AND sa.applicant_user_id = safeher_private.current_user_id()
      AND sa.status = 'draft'
  ));

ALTER TABLE scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarships FORCE ROW LEVEL SECURITY;
CREATE POLICY scholarships_read_scope ON scholarships
  FOR SELECT USING (
    status = 'published'
    OR safeher_private.has_permission('scholarships.manage')
    OR safeher_private.has_permission('scholarship.application.review')
  );
CREATE POLICY scholarships_manage ON scholarships
  FOR ALL USING (safeher_private.has_permission('scholarships.manage'))
  WITH CHECK (safeher_private.has_permission('scholarships.manage'));

ALTER TABLE employment_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE employment_applications FORCE ROW LEVEL SECURITY;
CREATE POLICY employment_applications_scope ON employment_applications
  FOR ALL USING (
    applicant_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('career.application.review')
  )
  WITH CHECK (
    applicant_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('career.application.review')
  );

ALTER TABLE career_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE career_opportunities FORCE ROW LEVEL SECURITY;
CREATE POLICY career_opportunities_read_published ON career_opportunities
  FOR SELECT USING (
    status = 'published'
    OR safeher_private.has_permission('career.opportunities.manage')
    OR safeher_private.has_permission('career.application.review')
  );
CREATE POLICY career_opportunities_manage ON career_opportunities
  FOR ALL USING (safeher_private.has_permission('career.opportunities.manage'))
  WITH CHECK (safeher_private.has_permission('career.opportunities.manage'));

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;
CREATE POLICY organizations_read_verified_or_manager ON organizations
  FOR SELECT USING (
    verified_at IS NOT NULL
    OR safeher_private.has_permission('organizations.manage')
  );
CREATE POLICY organizations_manage ON organizations
  FOR ALL USING (safeher_private.has_permission('organizations.manage'))
  WITH CHECK (safeher_private.has_permission('organizations.manage'));

ALTER TABLE employers ENABLE ROW LEVEL SECURITY;
ALTER TABLE employers FORCE ROW LEVEL SECURITY;
CREATE POLICY employers_read_public_listing ON employers
  FOR SELECT USING (
    safeher_private.has_permission('organizations.manage')
    OR EXISTS (
      SELECT 1 FROM public.career_opportunities co
      WHERE co.employer_organization_id = organization_id
        AND co.status = 'published'
    )
  );
CREATE POLICY employers_manage ON employers
  FOR ALL USING (safeher_private.has_permission('organizations.manage'))
  WITH CHECK (safeher_private.has_permission('organizations.manage'));

ALTER TABLE competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitions FORCE ROW LEVEL SECURITY;
CREATE POLICY competitions_read_scope ON competitions
  FOR SELECT USING (
    status IN ('open', 'judging', 'completed')
    OR created_by_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('innovation.competitions.manage')
  );
CREATE POLICY competitions_manage ON competitions
  FOR ALL USING (
    created_by_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('innovation.competitions.manage')
  )
  WITH CHECK (
    created_by_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('innovation.competitions.manage')
  );

ALTER TABLE competition_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY competition_entries_read_scope ON competition_entries
  FOR SELECT USING (
    submitted_by_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('innovation.competitions.review')
  );
CREATE POLICY competition_entries_create_self ON competition_entries
  FOR INSERT WITH CHECK (submitted_by_user_id = safeher_private.current_user_id());
CREATE POLICY competition_entries_review ON competition_entries
  FOR UPDATE USING (safeher_private.has_permission('innovation.competitions.review'))
  WITH CHECK (safeher_private.has_permission('innovation.competitions.review'));

ALTER TABLE funding_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_opportunities FORCE ROW LEVEL SECURITY;
CREATE POLICY funding_opportunities_read_published ON funding_opportunities
  FOR SELECT USING (
    status = 'published'
    OR safeher_private.has_permission('innovation.funding.manage')
  );
CREATE POLICY funding_opportunities_manage ON funding_opportunities
  FOR ALL USING (safeher_private.has_permission('innovation.funding.manage'))
  WITH CHECK (safeher_private.has_permission('innovation.funding.manage'));

ALTER TABLE funding_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_applications FORCE ROW LEVEL SECURITY;
CREATE POLICY funding_applications_scope ON funding_applications
  FOR ALL USING (
    applicant_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('innovation.funding.review')
  )
  WITH CHECK (
    applicant_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('innovation.funding.review')
  );

ALTER TABLE training_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_programs FORCE ROW LEVEL SECURITY;
CREATE POLICY training_programs_read_scope ON training_programs
  FOR SELECT USING (
    (status = 'published' AND (
      university_id IS NULL
      OR safeher_private.can_access_university(university_id)
    ))
    OR created_by_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  );
CREATE POLICY training_programs_create_scope ON training_programs
  FOR INSERT WITH CHECK (
    created_by_user_id = safeher_private.current_user_id()
    AND (university_id IS NULL
      OR safeher_private.can_manage_university(university_id)
      OR safeher_private.has_permission('training.program.manage'))
  );
CREATE POLICY training_programs_update_scope ON training_programs
  FOR UPDATE USING (
    created_by_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
    OR safeher_private.has_permission('training.program.manage')
  )
  WITH CHECK (
    created_by_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
    OR safeher_private.has_permission('training.program.manage')
  );

ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills FORCE ROW LEVEL SECURITY;
CREATE POLICY skills_read_all ON skills FOR SELECT USING (true);
CREATE POLICY skills_manage_privileged ON skills
  FOR ALL USING (safeher_private.has_permission('skills.manage'))
  WITH CHECK (safeher_private.has_permission('skills.manage'));

ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills FORCE ROW LEVEL SECURITY;
CREATE POLICY user_skills_read_scope ON user_skills
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('skills.read')
  );
CREATE POLICY user_skills_manage_self ON user_skills
  FOR ALL USING (user_id = safeher_private.current_user_id())
  WITH CHECK (user_id = safeher_private.current_user_id());

ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates FORCE ROW LEVEL SECURITY;
CREATE POLICY certificates_read_scope ON certificates
  FOR SELECT USING (
    recipient_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('certificates.read')
  );
CREATE POLICY certificates_manage_privileged ON certificates
  FOR ALL USING (safeher_private.has_permission('certificates.manage'))
  WITH CHECK (safeher_private.has_permission('certificates.manage'));

ALTER TABLE career_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE career_profiles FORCE ROW LEVEL SECURITY;
CREATE POLICY career_profiles_read_scope ON career_profiles
  FOR SELECT USING (
    visibility = 'public'
    OR user_id = safeher_private.current_user_id()
    OR (visibility = 'mentors' AND safeher_private.has_role('mentor'))
    OR safeher_private.has_permission('career.profiles.read')
  );
CREATE POLICY career_profiles_create_self ON career_profiles
  FOR INSERT WITH CHECK (user_id = safeher_private.current_user_id());
CREATE POLICY career_profiles_update_self ON career_profiles
  FOR UPDATE USING (user_id = safeher_private.current_user_id())
  WITH CHECK (user_id = safeher_private.current_user_id());

ALTER TABLE training_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_enrollments FORCE ROW LEVEL SECURITY;
CREATE POLICY training_enrollments_read_scope ON training_enrollments
  FOR SELECT USING (
    learner_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('training.enrollments.read')
  );
CREATE POLICY training_enrollments_create_self ON training_enrollments
  FOR INSERT WITH CHECK (
    learner_user_id = safeher_private.current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.training_programs tp
      WHERE tp.id = training_program_id AND tp.status = 'published'
    )
  );

ALTER TABLE innovation_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE innovation_projects FORCE ROW LEVEL SECURITY;
CREATE POLICY innovation_projects_read_scope ON innovation_projects
  FOR SELECT USING (
    visibility = 'public'
    OR owner_user_id = safeher_private.current_user_id()
    OR safeher_private.is_project_member(id)
    OR (visibility = 'university' AND university_id IS NOT NULL
      AND safeher_private.can_access_university(university_id))
  );
CREATE POLICY innovation_projects_create_owner ON innovation_projects
  FOR INSERT WITH CHECK (
    owner_user_id = safeher_private.current_user_id()
    AND (university_id IS NULL
      OR safeher_private.can_access_university(university_id))
  );
CREATE POLICY innovation_projects_update_owner_or_admin ON innovation_projects
  FOR UPDATE USING (
    owner_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  )
  WITH CHECK (
    owner_user_id = safeher_private.current_user_id()
    OR (university_id IS NOT NULL
      AND safeher_private.can_manage_university(university_id))
  );

ALTER TABLE startup_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE startup_ideas FORCE ROW LEVEL SECURITY;
CREATE POLICY startup_ideas_read_project_scope ON startup_ideas
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.innovation_projects ip
    WHERE ip.id = project_id
      AND (ip.owner_user_id = safeher_private.current_user_id()
        OR safeher_private.is_project_member(ip.id)
        OR ip.visibility = 'public'
        OR (ip.visibility = 'university' AND ip.university_id IS NOT NULL
          AND safeher_private.can_access_university(ip.university_id)))
  ));
CREATE POLICY startup_ideas_create_project_owner ON startup_ideas
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.innovation_projects ip
    WHERE ip.id = project_id AND ip.owner_user_id = safeher_private.current_user_id()
  ));
CREATE POLICY startup_ideas_update_project_owner ON startup_ideas
  FOR UPDATE USING (EXISTS (
    SELECT 1 FROM public.innovation_projects ip
    WHERE ip.id = project_id
      AND (ip.owner_user_id = safeher_private.current_user_id()
        OR (ip.university_id IS NOT NULL
          AND safeher_private.can_manage_university(ip.university_id)))
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.innovation_projects ip
    WHERE ip.id = project_id
      AND (ip.owner_user_id = safeher_private.current_user_id()
        OR (ip.university_id IS NOT NULL
          AND safeher_private.can_manage_university(ip.university_id)))
  ));

ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY project_members_read_scope ON project_members
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR safeher_private.is_project_member(project_id)
    OR EXISTS (
      SELECT 1 FROM public.innovation_projects ip
      WHERE ip.id = project_id
        AND (ip.owner_user_id = safeher_private.current_user_id()
          OR (ip.university_id IS NOT NULL
            AND safeher_private.can_manage_university(ip.university_id)))
    )
  );
CREATE POLICY project_members_create_owner ON project_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.innovation_projects ip
      WHERE ip.id = project_id AND ip.owner_user_id = safeher_private.current_user_id()
    )
  );
CREATE POLICY project_members_update_owner ON project_members
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.innovation_projects ip
      WHERE ip.id = project_id AND ip.owner_user_id = safeher_private.current_user_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.innovation_projects ip
      WHERE ip.id = project_id AND ip.owner_user_id = safeher_private.current_user_id()
    )
  );

ALTER TABLE protection.protection_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.protection_cases FORCE ROW LEVEL SECURITY;
CREATE POLICY protection_cases_submit ON protection.protection_cases
  FOR INSERT WITH CHECK (
    (is_anonymous AND reporter_user_id IS NULL
      AND safeher_private.is_current_protection_intake_case(id))
    OR (NOT is_anonymous AND reporter_user_id = safeher_private.current_user_id())
  );
CREATE POLICY protection_cases_read_scope ON protection.protection_cases
  FOR SELECT USING (
    (NOT is_anonymous AND reporter_user_id = safeher_private.current_user_id())
    OR safeher_private.can_access_protection_case(id)
    OR safeher_private.is_current_protection_intake_case(id)
  );
CREATE POLICY protection_cases_update_staff ON protection.protection_cases
  FOR UPDATE USING (
    safeher_private.has_permission('protection.case.manage')
    OR (safeher_private.has_permission('protection.case.update_assigned')
      AND EXISTS (
        SELECT 1 FROM protection.case_assignments ca
        WHERE ca.case_id = id
          AND ca.assignee_user_id = safeher_private.current_user_id()
          AND ca.status = 'active'
      ))
  )
  WITH CHECK (
    safeher_private.has_permission('protection.case.manage')
    OR (safeher_private.has_permission('protection.case.update_assigned')
      AND EXISTS (
        SELECT 1 FROM protection.case_assignments ca
        WHERE ca.case_id = id
          AND ca.assignee_user_id = safeher_private.current_user_id()
          AND ca.status = 'active'
      ))
  );

ALTER TABLE protection.protection_case_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.protection_case_details FORCE ROW LEVEL SECURITY;
CREATE POLICY protection_details_create ON protection.protection_case_details
  FOR INSERT WITH CHECK (
    safeher_private.has_permission('protection.case.manage')
    OR safeher_private.is_current_protection_intake_case(case_id)
    OR EXISTS (
      SELECT 1 FROM protection.protection_cases pc
      WHERE pc.id = case_id
        AND NOT pc.is_anonymous
        AND pc.reporter_user_id = safeher_private.current_user_id()
    )
  );
CREATE POLICY protection_details_read_scope ON protection.protection_case_details
  FOR SELECT USING (
    safeher_private.can_access_protection_case(case_id)
    OR EXISTS (
      SELECT 1 FROM protection.protection_cases pc
      WHERE pc.id = case_id AND NOT pc.is_anonymous
        AND pc.reporter_user_id = safeher_private.current_user_id()
    )
  );
CREATE POLICY protection_details_update_staff ON protection.protection_case_details
  FOR UPDATE USING (safeher_private.has_permission('protection.case.manage'))
  WITH CHECK (safeher_private.has_permission('protection.case.manage'));

ALTER TABLE protection.sos_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.sos_alerts FORCE ROW LEVEL SECURITY;
CREATE POLICY sos_alerts_submit_self ON protection.sos_alerts
  FOR INSERT WITH CHECK (user_id = safeher_private.current_user_id());
CREATE POLICY sos_alerts_read_scope ON protection.sos_alerts
  FOR SELECT USING (
    user_id = safeher_private.current_user_id()
    OR (case_id IS NOT NULL AND safeher_private.can_access_protection_case(case_id))
    OR safeher_private.has_permission('protection.sos.receive')
  );
CREATE POLICY sos_alerts_update_staff ON protection.sos_alerts
  FOR UPDATE USING (safeher_private.has_permission('protection.sos.receive'))
  WITH CHECK (safeher_private.has_permission('protection.sos.receive'));

ALTER TABLE protection.case_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.case_assignments FORCE ROW LEVEL SECURITY;
CREATE POLICY case_assignments_read_scope ON protection.case_assignments
  FOR SELECT USING (
    assignee_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('protection.case.assign')
  );
CREATE POLICY case_assignments_manage ON protection.case_assignments
  FOR ALL USING (safeher_private.has_permission('protection.case.assign'))
  WITH CHECK (safeher_private.has_permission('protection.case.assign'));

ALTER TABLE protection.case_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.case_updates FORCE ROW LEVEL SECURITY;
CREATE POLICY case_updates_read_scope ON protection.case_updates
  FOR SELECT USING (
    safeher_private.has_permission('protection.case.read_all')
    OR EXISTS (
      SELECT 1 FROM protection.case_assignments ca
      WHERE ca.case_id = case_id
        AND ca.assignee_user_id = safeher_private.current_user_id()
        AND ca.status = 'active'
    )
    OR (visibility = 'reporter' AND EXISTS (
      SELECT 1 FROM protection.protection_cases pc
      WHERE pc.id = case_id AND pc.reporter_user_id = safeher_private.current_user_id()
        AND NOT pc.is_anonymous
    ))
  );
CREATE POLICY case_updates_create_staff ON protection.case_updates
  FOR INSERT WITH CHECK (
    safeher_private.has_permission('protection.case.manage')
    OR EXISTS (
      SELECT 1 FROM protection.case_assignments ca
      WHERE ca.case_id = case_id
        AND ca.assignee_user_id = safeher_private.current_user_id()
        AND ca.status = 'active'
    )
  );

ALTER TABLE protection.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.referrals FORCE ROW LEVEL SECURITY;
CREATE POLICY referrals_staff_only ON protection.referrals
  FOR ALL USING (
    safeher_private.has_permission('protection.case.manage')
    OR EXISTS (
      SELECT 1 FROM protection.case_assignments ca
      WHERE ca.case_id = case_id
        AND ca.assignee_user_id = safeher_private.current_user_id()
        AND ca.status = 'active'
    )
  )
  WITH CHECK (
    safeher_private.has_permission('protection.case.manage')
    OR EXISTS (
      SELECT 1 FROM protection.case_assignments ca
      WHERE ca.case_id = case_id
        AND ca.assignee_user_id = safeher_private.current_user_id()
        AND ca.status = 'active'
    )
  );

ALTER TABLE protection.confidential_evidence_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.confidential_evidence_metadata FORCE ROW LEVEL SECURITY;
CREATE POLICY confidential_evidence_read_scope ON protection.confidential_evidence_metadata
  FOR SELECT USING (safeher_private.can_access_protection_case(case_id));
CREATE POLICY confidential_evidence_create_staff ON protection.confidential_evidence_metadata
  FOR INSERT WITH CHECK (
    safeher_private.has_permission('protection.evidence.manage')
    AND safeher_private.can_access_protection_case(case_id)
  );

ALTER TABLE protection.support_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE protection.support_services FORCE ROW LEVEL SECURITY;
CREATE POLICY support_services_read_public ON protection.support_services
  FOR SELECT USING (
    is_published OR safeher_private.has_permission('protection.services.manage')
  );
CREATE POLICY support_services_create_staff ON protection.support_services
  FOR INSERT WITH CHECK (safeher_private.has_permission('protection.services.manage'));
CREATE POLICY support_services_update_staff ON protection.support_services
  FOR UPDATE USING (safeher_private.has_permission('protection.services.manage'))
  WITH CHECK (safeher_private.has_permission('protection.services.manage'));

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;
CREATE POLICY notifications_owner_only ON notifications
  FOR ALL USING (recipient_user_id = safeher_private.current_user_id())
  WITH CHECK (recipient_user_id = safeher_private.current_user_id());

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations FORCE ROW LEVEL SECURITY;
CREATE POLICY conversations_participant_read ON conversations
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.conversation_participants cp
    WHERE cp.conversation_id = id
      AND cp.user_id = safeher_private.current_user_id()
      AND cp.left_at IS NULL
  ));
CREATE POLICY conversations_create_owner ON conversations
  FOR INSERT WITH CHECK (created_by_user_id = safeher_private.current_user_id());

ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_participants FORCE ROW LEVEL SECURITY;
CREATE POLICY conversation_participants_read_self ON conversation_participants
  FOR SELECT USING (user_id = safeher_private.current_user_id());
CREATE POLICY conversation_participants_add_self ON conversation_participants
  FOR INSERT WITH CHECK (
    user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('communication.manage')
  );

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages FORCE ROW LEVEL SECURITY;
CREATE POLICY messages_participant_read ON messages
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.conversation_participants cp
    WHERE cp.conversation_id = conversation_id
      AND cp.user_id = safeher_private.current_user_id()
      AND cp.left_at IS NULL
  ));
CREATE POLICY messages_participant_send ON messages
  FOR INSERT WITH CHECK (
    sender_user_id = safeher_private.current_user_id()
    AND EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = conversation_id
        AND cp.user_id = safeher_private.current_user_id()
        AND cp.left_at IS NULL
    )
  );

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY audit_logs_read_privileged ON audit_logs
  FOR SELECT USING (safeher_private.has_permission('audit.read'));
CREATE POLICY audit_logs_insert_actor ON audit_logs
  FOR INSERT WITH CHECK (
    actor_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('audit.write')
  );

ALTER TABLE content_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY content_reports_read_reporter_or_reviewer ON content_reports
  FOR SELECT USING (
    reporter_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('content.reports.review')
  );
CREATE POLICY content_reports_create_self ON content_reports
  FOR INSERT WITH CHECK (reporter_user_id = safeher_private.current_user_id());
CREATE POLICY content_reports_review ON content_reports
  FOR UPDATE USING (safeher_private.has_permission('content.reports.review'))
  WITH CHECK (safeher_private.has_permission('content.reports.review'));

ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings FORCE ROW LEVEL SECURITY;
CREATE POLICY system_settings_main_admin_read ON system_settings
  FOR SELECT USING (safeher_private.has_role('main_admin'));
CREATE POLICY system_settings_main_admin_write ON system_settings
  FOR ALL USING (safeher_private.has_role('main_admin'))
  WITH CHECK (safeher_private.has_role('main_admin'));

ALTER TABLE file_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_metadata FORCE ROW LEVEL SECURITY;
CREATE POLICY file_metadata_read_scope ON file_metadata
  FOR SELECT USING (
    visibility = 'public'
    OR owner_user_id = safeher_private.current_user_id()
    OR (visibility = 'confidential'
      AND safeher_private.can_read_evidence_file(id))
    OR safeher_private.has_permission('files.manage')
  );
CREATE POLICY file_metadata_create_owner ON file_metadata
  FOR INSERT WITH CHECK (
    owner_user_id = safeher_private.current_user_id()
    OR safeher_private.has_permission('files.manage')
  );

