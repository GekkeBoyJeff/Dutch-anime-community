-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.page_version_status AS ENUM (
  'draft',
  'waiting',
  'returned',
  'live',
  'replaced'
);