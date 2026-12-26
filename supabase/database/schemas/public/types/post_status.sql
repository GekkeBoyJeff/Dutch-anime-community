-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.post_status AS ENUM (
  'draft',
  'published',
  'ended'
);