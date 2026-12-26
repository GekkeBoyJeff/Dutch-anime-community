-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.events (
  id                 bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  slug               text                     NOT NULL,
  kind               public.event_kind        NOT NULL,
  status             public.event_status      DEFAULT 'concept'::public.event_status NOT NULL,
  photo_path         text,
  name               text                     NOT NULL,
  short_description  text,
  description        text,
  starts_at          timestamp with time zone,
  ends_at            timestamp with time zone,
  place              text,
  is_weekly          boolean                  DEFAULT false NOT NULL,
  signup_limit       integer,
  contribution       text,
  bring_along        text,
  age_note           text,
  created_by         bigint                   DEFAULT private.current_member_id(),
  created_at         timestamp with time zone DEFAULT now() NOT NULL,
  has_waitlist       boolean                  DEFAULT true NOT NULL,
  contribution_cents integer
);

CREATE INDEX events_created_by_idx ON public.events (created_by);

CREATE INDEX events_starts_at_idx ON public.events (starts_at);

CREATE TRIGGER create_con_edition
  AFTER INSERT ON public.events
  FOR EACH ROW
  WHEN (new.kind = 'con'::public.event_kind)
  EXECUTE FUNCTION private.create_con_edition();

CREATE TRIGGER fill_spots_after_new_limit
  AFTER UPDATE OF signup_limit ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION private.fill_spots_after_new_limit();

CREATE TRIGGER log_event_published
  AFTER INSERT OR UPDATE OF status ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION private.log_event_published();

CREATE TRIGGER notify_changed_event
  AFTER UPDATE OF starts_at, ends_at, place ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_changed_event();

CREATE TRIGGER notify_published_event
  AFTER INSERT OR UPDATE OF status ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_published_event();

CREATE TRIGGER notify_staff_of_published_con
  AFTER UPDATE OF status ON public.events
  FOR EACH ROW
  WHEN (new.kind = 'con'::public.event_kind AND new.status = 'published'::public.event_status AND old.status IS DISTINCT FROM new.status)
  EXECUTE FUNCTION private.notify_staff_of_published_con();

CREATE POLICY "Members read published events; the event team reads concepts" ON public.events
  FOR SELECT
  TO authenticated
  USING (((status = 'published'::public.event_status) OR (( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access)));

CREATE POLICY "The event team changes events" ON public.events
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The event team plans events" ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The site reads published events" ON public.events
  FOR SELECT
  TO anon
  USING ((status = 'published'::public.event_status));

COMMENT ON TABLE public.events IS 'The events of DAC: meetups, cons and online events. A published event is for everyone signed in, and for anon (which the build of the site reads with) without who made it: the host comes through event_hosts(); a concept only for the event team. There is no delete grant, because removing goes through delete_event(), which first tells everyone on its list, and kind and slug are not in the update grant, so they stay as they were made.';

COMMENT ON COLUMN public.events.photo_path IS 'The photo in the public bucket event-photos, under a random name: anyone with its path can open it, so the photo of a concept stays hidden only because its path is in the concept''s row, which RLS keeps from everyone outside the event team. Only the event team uploads, replaces and removes these files.';

ALTER TABLE public.events
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.events
  ADD CONSTRAINT events_age_note_check CHECK (char_length(age_note) >= 1 AND char_length(age_note) <= 200);

ALTER TABLE public.events
  ADD CONSTRAINT events_bring_along_check CHECK (char_length(bring_along) >= 1 AND char_length(bring_along) <= 200);

ALTER TABLE public.events
  ADD CONSTRAINT events_check CHECK (ends_at > starts_at);

ALTER TABLE public.events
  ADD CONSTRAINT events_check1 CHECK (status = 'concept'::public.event_status OR place IS NOT NULL);

ALTER TABLE public.events
  ADD CONSTRAINT events_contribution_cents_check CHECK (contribution_cents >= 0 AND contribution_cents <= 10000000);

ALTER TABLE public.events
  ADD CONSTRAINT events_contribution_check CHECK (char_length(contribution) >= 1 AND char_length(contribution) <= 200);

ALTER TABLE public.events
  ADD CONSTRAINT events_description_check CHECK (char_length(description) <= 4000);

ALTER TABLE public.events
  ADD CONSTRAINT events_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 100);

ALTER TABLE public.events
  ADD CONSTRAINT events_pkey PRIMARY KEY (id);

ALTER TABLE public.events
  ADD CONSTRAINT events_place_check CHECK (char_length(place) >= 1 AND char_length(place) <= 200);

ALTER TABLE public.events
  ADD CONSTRAINT events_published_with_a_date CHECK (status = 'concept'::public.event_status OR starts_at IS NOT NULL);

ALTER TABLE public.events
  ADD CONSTRAINT events_short_description_check CHECK (char_length(short_description) <= 120);

ALTER TABLE public.events
  ADD CONSTRAINT events_signup_limit_check CHECK (signup_limit >= 1 AND signup_limit <= 10000);

ALTER TABLE public.events
  ADD CONSTRAINT events_slug_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text AND char_length(slug) <= 80);

ALTER TABLE public.events
  ADD CONSTRAINT events_slug_key UNIQUE (slug);

ALTER TABLE public.events
  ADD CONSTRAINT events_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT SELECT
  (age_note, bring_along, contribution, contribution_cents, description, ends_at, id, is_weekly, kind, name, photo_path, place, short_description, signup_limit, slug, starts_at,
  status) ON public.events TO anon;

GRANT INSERT
  (age_note, bring_along, contribution, contribution_cents, description, ends_at, has_waitlist, is_weekly, kind, name, photo_path, place, short_description, signup_limit, slug,
  starts_at, status) ON public.events TO authenticated;

GRANT SELECT ON public.events TO authenticated;

GRANT UPDATE
  (age_note, bring_along, contribution, contribution_cents, description, ends_at, has_waitlist, is_weekly, name, photo_path, place, short_description, signup_limit, starts_at,
  status) ON public.events TO authenticated;