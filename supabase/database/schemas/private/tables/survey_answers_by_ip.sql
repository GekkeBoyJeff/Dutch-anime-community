-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE private.survey_answers_by_ip (
  survey_id  bigint                   NOT NULL,
  ip_hash    text                     NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX survey_answers_by_ip_survey_id_ip_hash_idx ON private.survey_answers_by_ip (survey_id, ip_hash, created_at);

COMMENT ON TABLE private.survey_answers_by_ip IS 'One row per stored answer without an account that carried an X-Forwarded-For header, holding a keyed hash of the first address in it: what the limit per survey counts. A row older than an hour no longer counts and is removed when the next such answer is stored or by the nightly clean-up. In private, so the API cannot reach it; it holds no response id, and a response holds no time, so a row here cannot be matched to the answers.';

ALTER TABLE private.survey_answers_by_ip
  ADD CONSTRAINT survey_answers_by_ip_ip_hash_check CHECK (char_length(ip_hash) = 64);

ALTER TABLE private.survey_answers_by_ip
  ADD CONSTRAINT survey_answers_by_ip_survey_id_fkey FOREIGN KEY (survey_id) REFERENCES public.surveys(id) ON DELETE CASCADE;