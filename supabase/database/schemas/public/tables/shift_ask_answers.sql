-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.shift_ask_answers (
  ask_id      bigint                   NOT NULL,
  staff_id    bigint                   NOT NULL,
  can_help    boolean,
  answered_at timestamp with time zone,
  read_at     timestamp with time zone
);

CREATE INDEX shift_ask_answers_staff_id_idx ON public.shift_ask_answers (staff_id);

CREATE POLICY "The event team reads every answer, the staff their own" ON public.shift_ask_answers
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = shift_ask_answers.staff_id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id)))))));

CREATE POLICY "Who was asked marks the outcome as seen" ON public.shift_ask_answers
  FOR UPDATE
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = shift_ask_answers.staff_id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id))))));

ALTER TABLE public.shift_ask_answers
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.shift_ask_answers
  ADD CONSTRAINT shift_ask_answers_pkey PRIMARY KEY (ask_id, staff_id);

ALTER TABLE public.shift_ask_answers
  ADD CONSTRAINT shift_ask_answers_ask_id_fkey FOREIGN KEY (ask_id) REFERENCES public.shift_asks(id) ON DELETE CASCADE;

ALTER TABLE public.shift_ask_answers
  ADD CONSTRAINT shift_ask_answers_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT SELECT ON public.shift_ask_answers TO authenticated;

GRANT UPDATE (read_at) ON public.shift_ask_answers TO authenticated;

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON public.shift_ask_answers TO service_role;