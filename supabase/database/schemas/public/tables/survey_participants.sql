-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.survey_participants (
  survey_id bigint NOT NULL,
  member_id bigint NOT NULL
);

CREATE INDEX survey_participants_member_id_idx ON public.survey_participants (member_id);

CREATE POLICY "Members read their own participation" ON public.survey_participants
  FOR SELECT
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

COMMENT ON TABLE public.survey_participants IS 'Who took part in a survey, one row per member, for "once per member", and deliberately nothing else. A member reads only their own rows; nobody reads who else took part, because that list beside the anonymous answers is exactly what must stay apart.';

ALTER TABLE public.survey_participants
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.survey_participants
  ADD CONSTRAINT survey_participants_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

ALTER TABLE public.survey_participants
  ADD CONSTRAINT survey_participants_pkey PRIMARY KEY (survey_id, member_id);

ALTER TABLE public.survey_participants
  ADD CONSTRAINT survey_participants_survey_id_fkey FOREIGN KEY (survey_id) REFERENCES public.surveys(id) ON DELETE CASCADE;

GRANT SELECT ON public.survey_participants TO authenticated;