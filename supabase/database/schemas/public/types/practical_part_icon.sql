-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.practical_part_icon AS ENUM (
  'info',
  'door',
  'car',
  'clock',
  'plug',
  'gem',
  'warning'
);