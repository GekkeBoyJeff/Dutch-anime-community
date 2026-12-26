-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.con_edition_days (
  id                bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id          bigint                   NOT NULL,
  day               date                     NOT NULL,
  opens_at          time without time zone   NOT NULL,
  closes_at         time without time zone   NOT NULL,
  night_arranged_at timestamp with time zone
);

CREATE TRIGGER keep_con_day_in_use
  BEFORE DELETE ON public.con_edition_days
  FOR EACH ROW
  EXECUTE FUNCTION private.keep_con_day_in_use();

CREATE POLICY "The event team changes days" ON public.con_edition_days
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The event team removes days" ON public.con_edition_days
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Members read the days of the cons they see" ON public.con_edition_days
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.events EVENT
  WHERE (event.id = con_edition_days.event_id))));

CREATE POLICY "The event team adds days to a con" ON public.con_edition_days
  FOR INSERT
  TO authenticated
  WITH CHECK (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (EXISTS ( SELECT 1
   FROM public.events event
  WHERE ((event.id = con_edition_days.event_id) AND (event.kind = 'con'::public.event_kind))))));

ALTER TABLE public.con_edition_days
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.con_edition_days
  ADD CONSTRAINT con_edition_days_check CHECK (closes_at > opens_at OR closes_at < '06:00:00'::time without time zone);

ALTER TABLE public.con_edition_days
  ADD CONSTRAINT con_edition_days_event_id_day_key UNIQUE (event_id, day);

ALTER TABLE public.con_edition_days
  ADD CONSTRAINT con_edition_days_pkey PRIMARY KEY (id);

ALTER TABLE public.con_edition_days
  ADD CONSTRAINT con_edition_days_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.con_edition_days TO authenticated;

GRANT INSERT (closes_at, day, event_id, opens_at) ON public.con_edition_days TO authenticated;

GRANT UPDATE (closes_at, day, opens_at) ON public.con_edition_days TO authenticated;