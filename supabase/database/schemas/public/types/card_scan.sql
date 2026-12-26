-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TYPE public.card_scan AS (
  is_counted      boolean,
  member_id       bigint,
  scanned_on      date,
  scanned_at      timestamp WITH time zone,
  visits          integer,
  name            text,
  handle          text,
  photo_url       text,
  favourite_anime text,
  rank            public.member_rank,
  is_banned       boolean,
  banned_since    date
);