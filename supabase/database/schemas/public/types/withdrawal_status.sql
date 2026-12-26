-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.withdrawal_status AS ENUM (
  'open',
  'kept',
  'removed'
);