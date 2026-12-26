-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.packing_list (
  id            bigint  GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id      bigint  NOT NULL,
  name          text    NOT NULL,
  staff_id      bigint  NOT NULL,
  is_packed     boolean DEFAULT false NOT NULL,
  is_taken_home boolean DEFAULT false NOT NULL
);

CREATE INDEX packing_list_event_id_idx ON public.packing_list (event_id);

CREATE INDEX packing_list_staff_id_idx ON public.packing_list (staff_id);

CREATE POLICY "The event team and the staff read the packing list" ON public.packing_list
  FOR SELECT
  TO authenticated
  USING (( SELECT private.can_see_con(packing_list.event_id) AS can_see_con));

CREATE POLICY "The event team removes things to bring" ON public.packing_list
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The event team adds things to bring" ON public.packing_list
  FOR INSERT
  TO authenticated
  WITH CHECK (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = packing_list.staff_id) AND (staff.event_id = packing_list.event_id))))));

CREATE POLICY "Who brings a thing ticks it" ON public.packing_list
  FOR UPDATE
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = packing_list.staff_id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id))))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = packing_list.staff_id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id))))));

COMMENT ON POLICY "Who brings a thing ticks it" ON public.packing_list IS 'Only the member on the staff who brings a thing ticks it as packed or taken home: the event team does not tick a thing someone else brings. The column grant lets an update reach nothing but those two ticks.';

ALTER TABLE public.packing_list
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.packing_list
  ADD CONSTRAINT packing_list_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.packing_list
  ADD CONSTRAINT packing_list_name_check CHECK (char_length(TRIM(BOTH FROM name)) >= 1 AND char_length(TRIM(BOTH FROM name)) <= 100);

ALTER TABLE public.packing_list
  ADD CONSTRAINT packing_list_pkey PRIMARY KEY (id);

ALTER TABLE public.packing_list
  ADD CONSTRAINT packing_list_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.packing_list TO authenticated;

GRANT INSERT (event_id, name, staff_id) ON public.packing_list TO authenticated;

GRANT UPDATE (is_packed, is_taken_home) ON public.packing_list TO authenticated;