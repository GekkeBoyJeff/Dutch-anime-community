-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.conventions (
  id                bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  name              text                     NOT NULL,
  place             text                     NOT NULL,
  address           text,
  editions_per_year integer                  DEFAULT 1 NOT NULL,
  website           text,
  contact_member_id bigint                   DEFAULT private.current_member_id(),
  created_at        timestamp with time zone DEFAULT now() NOT NULL,
  short_name        text                     NOT NULL,
  colour            public.convention_colour DEFAULT 'plum'::public.convention_colour NOT NULL,
  has_stand         boolean                  DEFAULT false NOT NULL,
  has_events        boolean                  DEFAULT false NOT NULL,
  logo_path         text
);

CREATE INDEX conventions_contact_member_id_idx ON public.conventions (contact_member_id);

CREATE UNIQUE INDEX conventions_name_idx ON public.conventions (lower(name));

CREATE TRIGGER remove_convention_documents
  BEFORE DELETE ON public.conventions
  FOR EACH ROW
  EXECUTE FUNCTION private.remove_convention_documents();

CREATE POLICY "Cons changes conventions" ON public.conventions
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons makes conventions" ON public.conventions
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons removes conventions" ON public.conventions
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons, the event team and an edition's staff read conventions" ON public.conventions
  FOR SELECT
  TO authenticated
  USING
    (((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) <> 'none'::public.access) OR (( SELECT
    private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR private.is_convention_staff(id)));

COMMENT ON COLUMN public.conventions.logo_path IS 'The logo in the public bucket convention-logos, which only Cons with edit access fills and empties. An SVG is allowed there because the dashboard shows a logo only as a picture, in which a script never runs.';

ALTER TABLE public.conventions
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_address_check CHECK (char_length(TRIM(BOTH FROM address)) >= 1 AND char_length(TRIM(BOTH FROM address)) <= 200);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_editions_per_year_check CHECK (editions_per_year >= 1 AND editions_per_year <= 4);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_has_stand_or_events_check CHECK (has_stand OR has_events);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_logo_path_check CHECK (char_length(logo_path) >= 1 AND char_length(logo_path) <= 200);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_name_check CHECK (char_length(TRIM(BOTH FROM name)) >= 1 AND char_length(TRIM(BOTH FROM name)) <= 100);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_pkey PRIMARY KEY (id);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_place_check CHECK (char_length(TRIM(BOTH FROM place)) >= 1 AND char_length(TRIM(BOTH FROM place)) <= 200);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_short_name_check CHECK (char_length(TRIM(BOTH FROM short_name)) >= 1 AND char_length(TRIM(BOTH FROM short_name)) <= 12);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_website_check CHECK (char_length(TRIM(BOTH FROM website)) >= 1 AND char_length(TRIM(BOTH FROM website)) <= 300);

ALTER TABLE public.conventions
  ADD CONSTRAINT conventions_contact_member_id_fkey FOREIGN KEY (contact_member_id) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT DELETE, SELECT ON public.conventions TO authenticated;

GRANT INSERT (address, colour, contact_member_id, editions_per_year, has_events, has_stand, logo_path, name, place, short_name, website),
  UPDATE (address, colour, contact_member_id, editions_per_year, has_events, has_stand, logo_path, name, place, short_name, website) ON public.conventions TO authenticated;