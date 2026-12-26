-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.notification_kind AS ENUM (
  'events',
  'reminders',
  'waitlist',
  'surveys',
  'moderation',
  'expense_claims',
  'internal_roles',
  'content',
  'mail',
  'forms',
  'announcements'
);