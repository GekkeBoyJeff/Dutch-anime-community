-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.mail_closings (
  id        bigint  GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id bigint,
  body      text    NOT NULL,
  is_used   boolean DEFAULT true NOT NULL
);

CREATE UNIQUE INDEX mail_closings_one_for_everyone ON public.mail_closings ((true))
  WHERE member_id IS NULL;

CREATE POLICY "A member reads their own closing" ON public.mail_closings
  FOR SELECT
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

CREATE POLICY "Web developers change DAC's closing" ON public.mail_closings
  FOR UPDATE
  TO authenticated
  USING (((member_id IS NULL) AND ( SELECT private.is_web_developer() AS is_web_developer)))
  WITH CHECK (((member_id IS NULL) AND ( SELECT private.is_web_developer() AS is_web_developer)));

CREATE POLICY "Who opens Berichten changes their own closing" ON public.mail_closings
  FOR UPDATE
  TO authenticated
  USING
    (((member_id = ( SELECT private.current_member_id() AS current_member_id)) AND (( SELECT private.access_level('messages'::public.dashboard_module) AS access_level) =
    'edit'::public.access)))
  WITH
    CHECK
    (((member_id = ( SELECT private.current_member_id() AS current_member_id)) AND (( SELECT private.access_level('messages'::public.dashboard_module) AS access_level) =
    'edit'::public.access)));

CREATE POLICY "Who opens Berichten reads DAC's closing" ON public.mail_closings
  FOR SELECT
  TO authenticated
  USING (((member_id IS NULL) AND (( SELECT private.access_level('messages'::public.dashboard_module) AS access_level) = 'edit'::public.access)));

CREATE POLICY "Who opens Berichten writes their own closing" ON public.mail_closings
  FOR INSERT
  TO authenticated
  WITH
    CHECK
    (((member_id = ( SELECT private.current_member_id() AS current_member_id)) AND (( SELECT private.access_level('messages'::public.dashboard_module) AS access_level) =
    'edit'::public.access)));

COMMENT ON TABLE public.mail_closings IS 'DAC''s closing for every answer, and a member''s own. Whoever may open Berichten reads DAC''s and writes their own, a member reads only their own, and only a web developer changes DAC''s; member_id is in no update grant, so a closing never changes hands.';

ALTER TABLE public.mail_closings
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mail_closings
  ADD CONSTRAINT mail_closings_body_check CHECK (char_length(body) >= 1 AND char_length(body) <= 2000);

ALTER TABLE public.mail_closings
  ADD CONSTRAINT mail_closings_check CHECK (member_id IS NOT NULL OR is_used);

ALTER TABLE public.mail_closings
  ADD CONSTRAINT mail_closings_member_id_key UNIQUE (member_id);

ALTER TABLE public.mail_closings
  ADD CONSTRAINT mail_closings_pkey PRIMARY KEY (id);

ALTER TABLE public.mail_closings
  ADD CONSTRAINT mail_closings_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

GRANT INSERT (body, is_used, member_id) ON public.mail_closings TO authenticated;

GRANT SELECT ON public.mail_closings TO authenticated;

GRANT UPDATE (body, is_used) ON public.mail_closings TO authenticated;