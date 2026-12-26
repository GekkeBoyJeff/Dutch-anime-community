-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.link_kind AS ENUM (
  'fight',
  'drove_away',
  'same_person',
  'other'
);