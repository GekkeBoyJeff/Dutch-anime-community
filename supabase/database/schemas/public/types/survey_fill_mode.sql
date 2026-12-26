-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.survey_fill_mode AS ENUM (
  'anonymous',
  'discord_name',
  'account'
);