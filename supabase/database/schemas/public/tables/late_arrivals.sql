-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.late_arrivals (
  staff_id        bigint                   NOT NULL,
  shift_starts_at timestamp with time zone NOT NULL,
  arrives_at      timestamp with time zone NOT NULL,
  said_at         timestamp with time zone DEFAULT now() NOT NULL
);

CREATE POLICY "The event team and the staff read who is later" ON public.late_arrivals
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.staff
  WHERE
    ((staff.id = late_arrivals.staff_id) AND ( SELECT private.can_see_con(staff.event_id) AS can_see_con) AND ((( SELECT private.access_level('events'::public.dashboard_module) AS
    access_level) = 'edit'::public.access) OR (NOT ( SELECT private.is_roster_hidden(staff.event_id) AS is_roster_hidden)))))));

COMMENT ON TABLE public.late_arrivals IS 'That someone on the staff arrives later at their shift, read by the event team and the con''s own staff, but not by the staff while the event team deals out the roster. Only report_late() writes it, and the line that comes with it is not kept here: it goes only into the notification to whoever made the event, so nobody else reads it.';

ALTER TABLE public.late_arrivals
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.late_arrivals
  ADD CONSTRAINT late_arrivals_later_check CHECK (arrives_at > shift_starts_at);

ALTER TABLE public.late_arrivals
  ADD CONSTRAINT late_arrivals_pkey PRIMARY KEY (staff_id, shift_starts_at);

ALTER TABLE public.late_arrivals
  ADD CONSTRAINT late_arrivals_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT SELECT ON public.late_arrivals TO authenticated;

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON public.late_arrivals TO service_role;