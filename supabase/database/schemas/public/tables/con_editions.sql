-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.con_editions (
  event_id          bigint                   NOT NULL,
  block_minutes     integer                  DEFAULT 120 NOT NULL,
  min_per_block     integer                  DEFAULT 3 NOT NULL,
  max_per_block     integer                  DEFAULT 6 NOT NULL,
  signup_closes_at  timestamp with time zone,
  setup_at          timestamp with time zone,
  staff_entrance    text,
  stand             text,
  needs_con_ticket  boolean                  DEFAULT false NOT NULL,
  ticket_url        text,
  convention_id     bigint,
  team_fills_roster boolean                  DEFAULT false NOT NULL,
  roster_sent_at    timestamp with time zone
);

CREATE INDEX con_editions_convention_id_idx ON public.con_editions (convention_id);

CREATE TRIGGER keep_roster_way_in_use
  BEFORE UPDATE OF team_fills_roster ON public.con_editions
  FOR EACH ROW
  WHEN (old.team_fills_roster IS DISTINCT FROM new.team_fills_roster)
  EXECUTE FUNCTION private.keep_roster_way_in_use();

CREATE POLICY "The event team changes a con's settings" ON public.con_editions
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Members read the settings of the cons they see" ON public.con_editions
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.events EVENT
  WHERE (event.id = con_editions.event_id))));

CREATE POLICY "The site reads the ticket of the cons it shows" ON public.con_editions
  FOR SELECT
  TO anon
  USING ((EXISTS ( SELECT 1
   FROM public.events EVENT
  WHERE (event.id = con_editions.event_id))));

COMMENT ON TABLE public.con_editions IS 'The settings of one con: its roster, its stand and its ticket. A row is made and removed only with its event (the trigger create_con_edition), so there is no insert or delete grant; the event team changes the settings.';

COMMENT ON POLICY "The site reads the ticket of the cons it shows" ON public.con_editions IS 'The build of the site reads as anon, so anon reads the two ticket settings of a con it may see and the event_id that ties them to its event (the column grant), and nothing else of it, such as the staff entrance.';

ALTER TABLE public.con_editions
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_block_minutes_check CHECK (block_minutes = ANY (ARRAY[60, 90, 120, 180, 240]));

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_check CHECK (min_per_block <= max_per_block);

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_max_per_block_check CHECK (max_per_block >= 1 AND max_per_block <= 50);

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_min_per_block_check CHECK (min_per_block >= 1 AND min_per_block <= 50);

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_pkey PRIMARY KEY (event_id);

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_staff_entrance_check CHECK (char_length(staff_entrance) >= 1 AND char_length(staff_entrance) <= 100);

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_stand_check CHECK (char_length(stand) >= 1 AND char_length(stand) <= 100);

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_ticket_url_check CHECK (char_length(ticket_url) >= 1 AND char_length(ticket_url) <= 300);

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_convention_id_fkey FOREIGN KEY (convention_id) REFERENCES public.conventions(id) ON DELETE SET NULL;

ALTER TABLE public.con_editions
  ADD CONSTRAINT con_editions_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

GRANT SELECT (event_id, needs_con_ticket, ticket_url) ON public.con_editions TO anon;

GRANT SELECT ON public.con_editions TO authenticated;

GRANT UPDATE
  (block_minutes, convention_id, max_per_block, min_per_block, needs_con_ticket, roster_sent_at, setup_at, signup_closes_at, staff_entrance, stand, team_fills_roster, ticket_url)
  ON public.con_editions TO authenticated;