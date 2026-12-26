-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.expense_claim_status AS ENUM (
  'open',
  'approved',
  'rejected',
  'paid'
);