-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.member_rank AS ENUM (
  'member',
  'stand_staff',
  'event_manager',
  'trial_yakuza',
  'yakuza',
  'head_yakuza',
  'oyabun'
);