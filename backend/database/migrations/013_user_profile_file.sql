ALTER TABLE users
  ADD COLUMN profile_file_id UUID
  REFERENCES file_metadata (id) ON DELETE SET NULL;

GRANT UPDATE (profile_file_id) ON users TO safeher_api;
