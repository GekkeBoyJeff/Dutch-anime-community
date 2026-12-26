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