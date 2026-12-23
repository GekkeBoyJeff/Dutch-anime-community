CREATE TYPE public.expense_claim_status AS ENUM (
  'open',
  'approved',
  'rejected',
  'paid'
);