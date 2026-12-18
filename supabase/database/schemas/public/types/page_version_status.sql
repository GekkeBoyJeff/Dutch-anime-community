CREATE TYPE public.page_version_status AS ENUM (
  'draft',
  'waiting',
  'returned',
  'live',
  'replaced'
);