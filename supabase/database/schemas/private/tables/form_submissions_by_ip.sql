-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE private.form_submissions_by_ip (
  ip_hash    text                     NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX form_submissions_by_ip_hash_created_at_idx ON private.form_submissions_by_ip (ip_hash, created_at);

COMMENT ON TABLE private.form_submissions_by_ip IS 'One row per form taken in with a known internet address, by a keyed hash of that address (HMAC with rate_limit_key), for the limit of forms per internet address: the address itself is never stored. A row counts for an hour; once older, it goes at the next such form or at the nightly clean-up. In private, so the API cannot reach it.';

ALTER TABLE private.form_submissions_by_ip
  ADD CONSTRAINT form_submissions_by_ip_ip_hash_check CHECK (char_length(ip_hash) = 64);