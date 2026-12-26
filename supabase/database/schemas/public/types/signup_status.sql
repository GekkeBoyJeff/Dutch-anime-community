-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.signup_status AS ENUM (
  'signed_up',
  'offered',
  'waitlist'
);