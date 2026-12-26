-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.card_step AS ENUM (
  'name',
  'photo',
  'anime',
  'about',
  'notifications'
);