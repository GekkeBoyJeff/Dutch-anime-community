-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE private.rate_limit_key (
  id  boolean DEFAULT true NOT NULL,
  key bytea   DEFAULT extensions.gen_random_bytes(32) NOT NULL
);

COMMENT ON TABLE private.rate_limit_key IS 'The random key for the hashes of internet addresses, made once; the limits per internet address on forms (submit_form_message()) and on survey answers without an account (limit_survey_answers_by_ip()) use it. In private, so the API cannot reach it, and with no grants.';

ALTER TABLE private.rate_limit_key
  ADD CONSTRAINT rate_limit_key_id_check CHECK (id);

ALTER TABLE private.rate_limit_key
  ADD CONSTRAINT rate_limit_key_pkey PRIMARY KEY (id);