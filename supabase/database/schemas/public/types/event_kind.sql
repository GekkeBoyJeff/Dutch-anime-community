-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.event_kind AS ENUM (
  'online',
  'meetup',
  'con'
);