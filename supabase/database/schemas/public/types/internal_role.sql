-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.internal_role AS ENUM (
  'editor',
  'treasurer',
  'web_developer'
);