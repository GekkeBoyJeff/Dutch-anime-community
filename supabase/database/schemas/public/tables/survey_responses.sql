CREATE TABLE public.survey_responses (
  id             uuid                    DEFAULT gen_random_uuid() NOT NULL,
  survey_id      bigint                  NOT NULL,
  mode           public.survey_fill_mode NOT NULL,
  discord_handle text,
  member_id      bigint,
  answers        jsonb                   DEFAULT '{}'::jsonb NOT NULL
);

CREATE INDEX survey_responses_member_id_idx ON public.survey_responses (member_id);

CREATE POLICY "Inhoud (edit) reads responses; members read their own" ON public.survey_responses
  FOR SELECT
  TO authenticated
  USING
    (((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (member_id = ( SELECT private.current_member_id() AS
    current_member_id))));

ALTER TABLE public.survey_responses
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_answers_check CHECK (jsonb_typeof(answers) = 'object'::text);

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_check CHECK (mode = 'discord_name'::public.survey_fill_mode OR discord_handle IS NULL);

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_check1 CHECK (mode <> 'discord_name'::public.survey_fill_mode OR discord_handle IS NOT NULL);

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_check2 CHECK (mode = 'account'::public.survey_fill_mode OR member_id IS NULL);

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_discord_handle_check CHECK (char_length(discord_handle) >= 1 AND char_length(discord_handle) <= 100);

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_pkey PRIMARY KEY (id);

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_survey_id_member_id_key UNIQUE (survey_id, member_id);

ALTER TABLE public.survey_responses
  ADD CONSTRAINT survey_responses_survey_id_fkey FOREIGN KEY (survey_id) REFERENCES public.surveys(id) ON DELETE CASCADE;

GRANT SELECT ON public.survey_responses TO authenticated;