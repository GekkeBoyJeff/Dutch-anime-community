-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.dashboard_module AS ENUM (
  'start',
  'events',
  'cons',
  'apps',
  'members',
  'money',
  'content',
  'messages',
  'manage',
  'me'
);