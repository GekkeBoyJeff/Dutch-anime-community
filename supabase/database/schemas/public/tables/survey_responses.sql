-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON TABLE public.survey_responses IS 'One filled-in survey. No time on purpose, because a time could be matched with when someone was seen online, and a random id (version 4) that says nothing about when or in which order. A response says how it was filled in and in whose name, so it is read only by Inhoud with edit access and by the member who answered with their account; read access to Inhoud gets the answers only through survey_results() and survey_open_answers(), without names, and there is no write grant: only functions write them, those of the survey and forget_member() and remove_expired_data(), which make a response anonymous when its member is forgotten or a year after the survey''s closing day.';

COMMENT ON COLUMN public.survey_responses.discord_handle IS 'The Discord name the person typed, for a survey filled in with a Discord name. Only its length is checked (1 to 100 characters), not whose name it is, so it is a name, not proof of who answered.';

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