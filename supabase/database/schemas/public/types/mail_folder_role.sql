-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.mail_folder_role AS ENUM (
  'inbox',
  'archive',
  'sent',
  'trash'
);