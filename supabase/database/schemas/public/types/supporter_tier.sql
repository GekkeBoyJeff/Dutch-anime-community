-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.supporter_tier AS ENUM (
  'shatei',
  'kaikei',
  'kyoudai'
);