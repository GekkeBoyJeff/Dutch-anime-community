CREATE TABLE public.staff_availability (
  staff_id  bigint                   NOT NULL,
  note      text,
  passed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE POLICY "Who passed it on and the event team read it" ON public.staff_availability
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = staff_availability.staff_id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id)))))));

ALTER TABLE public.staff_availability
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.staff_availability
  ADD CONSTRAINT staff_availability_note_check CHECK (char_length(note) >= 1 AND char_length(note) <= 200);

ALTER TABLE public.staff_availability
  ADD CONSTRAINT staff_availability_pkey PRIMARY KEY (staff_id);

ALTER TABLE public.staff_availability
  ADD CONSTRAINT staff_availability_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT SELECT ON public.staff_availability TO authenticated;

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON public.staff_availability TO service_role;