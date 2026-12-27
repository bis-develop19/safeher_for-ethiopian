CREATE TABLE communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  visibility community_visibility NOT NULL DEFAULT 'public',
  university_id UUID REFERENCES universities (id) ON DELETE RESTRICT,
  created_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT communities_name_nonempty_ck CHECK (length(btrim(name)) > 0),
  CONSTRAINT communities_university_visibility_ck CHECK (
    visibility <> 'university' OR university_id IS NOT NULL
  )
);

CREATE INDEX communities_university_status_idx ON communities (university_id, status);
CREATE INDEX communities_visibility_status_idx ON communities (visibility, status);

CREATE TABLE community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES communities (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  member_role community_member_role NOT NULL DEFAULT 'member',
  status community_member_status NOT NULL DEFAULT 'active',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  UNIQUE (community_id, user_id),
  CONSTRAINT community_members_leave_time_ck CHECK (
    left_at IS NULL OR left_at >= joined_at
  )
);

CREATE INDEX community_members_user_status_idx ON community_members (user_id, status);

CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES communities (id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  body TEXT NOT NULL,
  status learning_content_status NOT NULL DEFAULT 'published',
  edited_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT posts_body_nonempty_ck CHECK (length(btrim(body)) > 0)
);

CREATE INDEX posts_community_created_idx ON posts (community_id, created_at DESC);
CREATE INDEX posts_author_created_idx ON posts (author_user_id, created_at DESC);

CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  body TEXT NOT NULL,
  status learning_content_status NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT comments_body_nonempty_ck CHECK (length(btrim(body)) > 0)
);

CREATE INDEX comments_post_created_idx ON comments (post_id, created_at);
CREATE INDEX comments_author_created_idx ON comments (author_user_id, created_at DESC);

CREATE TABLE reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  post_id UUID REFERENCES posts (id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments (id) ON DELETE CASCADE,
  reaction reaction_kind NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT reactions_one_target_ck CHECK (
    (post_id IS NOT NULL AND comment_id IS NULL) OR
    (post_id IS NULL AND comment_id IS NOT NULL)
  )
);

CREATE UNIQUE INDEX reactions_user_post_uq
  ON reactions (user_id, post_id, reaction) WHERE post_id IS NOT NULL;
CREATE UNIQUE INDEX reactions_user_comment_uq
  ON reactions (user_id, comment_id, reaction) WHERE comment_id IS NOT NULL;
CREATE INDEX reactions_post_idx ON reactions (post_id) WHERE post_id IS NOT NULL;
CREATE INDEX reactions_comment_idx ON reactions (comment_id) WHERE comment_id IS NOT NULL;

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID REFERENCES communities (id) ON DELETE RESTRICT,
  university_id UUID REFERENCES universities (id) ON DELETE RESTRICT,
  organizer_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  location_or_link TEXT,
  status event_status NOT NULL DEFAULT 'draft',
  capacity INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT events_title_nonempty_ck CHECK (length(btrim(title)) > 0),
  CONSTRAINT events_time_ck CHECK (ends_at > starts_at),
  CONSTRAINT events_scope_ck CHECK (community_id IS NOT NULL OR university_id IS NOT NULL),
  CONSTRAINT events_capacity_ck CHECK (capacity IS NULL OR capacity > 0)
);

CREATE INDEX events_university_start_idx ON events (university_id, starts_at);
CREATE INDEX events_community_start_idx ON events (community_id, starts_at);

CREATE TABLE event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status event_registration_status NOT NULL DEFAULT 'registered',
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

CREATE INDEX event_registrations_user_status_idx ON event_registrations (user_id, status);
