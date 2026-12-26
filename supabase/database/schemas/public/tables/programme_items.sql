-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.programme_items (
  id               bigint                 GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id         bigint                 NOT NULL,
  starts_at        time without time zone NOT NULL,
  duration_minutes integer,
  title            text                   NOT NULL,
  note             text,
  host_member_id   bigint,
  day              date,
  is_staff_only    boolean                DEFAULT false NOT NULL
);

CREATE INDEX programme_items_event_id_idx ON public.programme_items (event_id, starts_at);

CREATE INDEX programme_items_host_member_id_idx ON public.programme_items (host_member_id);

CREATE TRIGGER tell_moved_part
  AFTER UPDATE OF day, starts_at, duration_minutes ON public.programme_items
  FOR EACH ROW
  WHEN (old.day IS DISTINCT FROM new.day OR old.starts_at IS DISTINCT FROM new.starts_at OR old.duration_minutes IS DISTINCT FROM new.duration_minutes)
  EXECUTE FUNCTION private.tell_moved_part();

CREATE POLICY "Members read the programme, the staff also its own parts" ON public.programme_items
  FOR SELECT
  TO authenticated
  USING (((EXISTS ( SELECT 1
   FROM public.events EVENT
  WHERE (event.id = programme_items.event_id))) AND
    ((NOT is_staff_only) OR (( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR private.is_con_staff(event_id))));

CREATE POLICY "The event team adds programme parts" ON public.programme_items
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The event team changes programme parts" ON public.programme_items
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The event team removes programme parts" ON public.programme_items
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The site reads the programme for visitors" ON public.programme_items
  FOR SELECT
  TO anon
  USING (((NOT is_staff_only) AND (EXISTS ( SELECT 1
   FROM public.events EVENT
  WHERE (event.id = programme_items.event_id)))));

COMMENT ON TABLE public.programme_items IS 'The parts of an event''s programme. anon reads the parts for visitors without host_member_id: the site shows the time and what happens, not who runs it; a part only for the staff is read by the event team and the con''s own staff alone.';

ALTER TABLE public.programme_items
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.programme_items
  ADD CONSTRAINT programme_items_day_fkey FOREIGN KEY (event_id, day) REFERENCES public.con_edition_days(event_id, day) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE public.programme_items
  ADD CONSTRAINT programme_items_duration_minutes_check CHECK (duration_minutes >= 5 AND duration_minutes <= 1440);

ALTER TABLE public.programme_items
  ADD CONSTRAINT programme_items_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.programme_items
  ADD CONSTRAINT programme_items_host_member_id_fkey FOREIGN KEY (host_member_id) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.programme_items
  ADD CONSTRAINT programme_items_note_check CHECK (char_length(note) >= 1 AND char_length(note) <= 100);

ALTER TABLE public.programme_items
  ADD CONSTRAINT programme_items_pkey PRIMARY KEY (id);

ALTER TABLE public.programme_items
  ADD CONSTRAINT programme_items_title_check CHECK (char_length(title) >= 1 AND char_length(title) <= 100);

GRANT SELECT (day, duration_minutes, event_id, id, is_staff_only, note, starts_at, title) ON public.programme_items TO anon;

GRANT DELETE, SELECT ON public.programme_items TO authenticated;

GRANT INSERT (day, duration_minutes, event_id, host_member_id, is_staff_only, note, starts_at, title) ON public.programme_items TO authenticated;

GRANT UPDATE (day, duration_minutes, host_member_id, is_staff_only, note, starts_at, title) ON public.programme_items TO authenticated;