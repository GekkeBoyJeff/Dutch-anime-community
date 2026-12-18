CREATE TABLE private.survey_answers_by_ip (
  survey_id  bigint                   NOT NULL,
  ip_hash    text                     NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX survey_answers_by_ip_survey_id_ip_hash_idx ON private.survey_answers_by_ip (survey_id, ip_hash, created_at);

ALTER TABLE private.survey_answers_by_ip
  ADD CONSTRAINT survey_answers_by_ip_ip_hash_check CHECK (char_length(ip_hash) = 64);

ALTER TABLE private.survey_answers_by_ip
  ADD CONSTRAINT survey_answers_by_ip_survey_id_fkey FOREIGN KEY (survey_id) REFERENCES public.surveys(id) ON DELETE CASCADE;