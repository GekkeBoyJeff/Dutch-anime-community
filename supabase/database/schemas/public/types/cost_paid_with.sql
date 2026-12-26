-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.cost_paid_with AS ENUM (
  'dac_account',
  'cash'
);