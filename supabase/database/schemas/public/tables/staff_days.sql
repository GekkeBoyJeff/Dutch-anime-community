-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.staff_days (
  staff_id        bigint                 NOT NULL,
  day_id          bigint                 NOT NULL,
  can_come        boolean                NOT NULL,
  available_from  time without time zone,
  available_until time without time zone
);

CREATE INDEX staff_days_day_id_idx ON public.staff_days (day_id);

CREATE POLICY "The event team and the staff read who can come which day" ON public.staff_days
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = staff_days.staff_id) AND ( SELECT private.can_see_con(staff.event_id) AS can_see_con)))));

COMMENT ON TABLE public.staff_days IS 'Whether someone on the staff can come on a day of a con, read by the event team and the con''s own staff. There is no write grant, so only the functions of the roster write it.';

ALTER TABLE public.staff_days
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.staff_days
  ADD CONSTRAINT staff_days_day_id_fkey FOREIGN KEY (day_id) REFERENCES public.con_edition_days(id) ON DELETE CASCADE;

ALTER TABLE public.staff_days
  ADD CONSTRAINT staff_days_part_check CHECK ((available_from IS NULL) = (available_until IS NULL) AND (can_come OR available_from IS NULL));

ALTER TABLE public.staff_days
  ADD CONSTRAINT staff_days_pkey PRIMARY KEY (staff_id, day_id);

ALTER TABLE public.staff_days
  ADD CONSTRAINT staff_days_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT SELECT ON public.staff_days TO authenticated;