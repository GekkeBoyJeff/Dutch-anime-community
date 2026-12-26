-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.cost_category AS ENUM (
  'print',
  'material',
  'stand_rent',
  'travel',
  'transport',
  'prizes',
  'hosting'
);