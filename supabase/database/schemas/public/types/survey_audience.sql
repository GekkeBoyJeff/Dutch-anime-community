-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.survey_audience AS ENUM (
  'everyone',
  'meetup_visitors',
  'staff',
  'scanned',
  'con_staff'
);