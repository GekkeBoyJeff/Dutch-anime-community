-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.message_topic AS ENUM (
  'contact',
  'cons',
  'partners',
  'pers',
  'help_mee'
);