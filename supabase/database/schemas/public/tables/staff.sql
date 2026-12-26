-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.staff (
  id         bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id   bigint                   NOT NULL,
  member_id  bigint,
  name       text,
  added_by   bigint                   DEFAULT private.current_member_id(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX staff_added_by_idx ON public.staff (added_by);

CREATE INDEX staff_member_id_idx ON public.staff (member_id);

CREATE TRIGGER notify_new_staff
  AFTER INSERT ON public.staff
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_new_staff();

CREATE POLICY "The event team adds staff to a con" ON public.staff
  FOR INSERT
  TO authenticated
  WITH CHECK (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (EXISTS ( SELECT 1
   FROM public.events event
  WHERE ((event.id = staff.event_id) AND (event.kind = 'con'::public.event_kind))))));

CREATE POLICY "The event team and the staff read the staff" ON public.staff
  FOR SELECT
  TO authenticated
  USING (( SELECT private.can_see_con(staff.event_id) AS can_see_con));

CREATE POLICY "The event team removes staff" ON public.staff
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

COMMENT ON TABLE public.staff IS 'Who helps at a con: a member, or someone without an account as just a name. The event team and the con''s own staff read it (can_see_con()), and of the users only the event team adds and removes people. A row also goes when its member deletes their account or is forgotten, and a year after the con is over.';

ALTER TABLE public.staff
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.staff
  ADD CONSTRAINT staff_added_by_fkey FOREIGN KEY (added_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.staff
  ADD CONSTRAINT staff_check CHECK (num_nonnulls(member_id, name) = 1);

ALTER TABLE public.staff
  ADD CONSTRAINT staff_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.staff
  ADD CONSTRAINT staff_event_id_member_id_key UNIQUE (event_id, member_id);

ALTER TABLE public.staff
  ADD CONSTRAINT staff_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

ALTER TABLE public.staff
  ADD CONSTRAINT staff_name_check CHECK (char_length(TRIM(BOTH FROM name)) >= 1 AND char_length(TRIM(BOTH FROM name)) <= 60);

ALTER TABLE public.staff
  ADD CONSTRAINT staff_pkey PRIMARY KEY (id);

GRANT DELETE, SELECT ON public.staff TO authenticated;

GRANT INSERT (event_id, member_id, name) ON public.staff TO authenticated;