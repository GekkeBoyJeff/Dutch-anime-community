-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON TABLE public.staff_availability IS 'That someone on the staff passed on when they can come, the moment they did and their line for the event team, read only by them and the event team; the days and hours themselves stand in staff_days, which the con''s own staff also reads. Only pass_availability() adds or changes a row, and a row goes with its staff row.';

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