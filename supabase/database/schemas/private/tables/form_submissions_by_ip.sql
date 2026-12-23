CREATE TABLE private.form_submissions_by_ip (
  ip_hash    text                     NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX form_submissions_by_ip_hash_created_at_idx ON private.form_submissions_by_ip (ip_hash, created_at);

ALTER TABLE private.form_submissions_by_ip
  ADD CONSTRAINT form_submissions_by_ip_ip_hash_check CHECK (char_length(ip_hash) = 64);