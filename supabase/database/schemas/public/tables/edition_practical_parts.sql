-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.edition_practical_parts (
  id                 bigint                     GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id           bigint                     NOT NULL,
  convention_part_id bigint,
  is_hidden          boolean                    DEFAULT false NOT NULL,
  "position"         integer                    DEFAULT 0 NOT NULL,
  title              text,
  icon               public.practical_part_icon,
  facts              jsonb,
  updated_by         bigint                     DEFAULT private.current_member_id(),
  updated_at         timestamp with time zone   DEFAULT now() NOT NULL
);

CREATE INDEX edition_practical_parts_convention_part_id_idx ON public.edition_practical_parts (convention_part_id);

CREATE INDEX edition_practical_parts_event_id_idx ON public.edition_practical_parts (event_id, "position");

CREATE INDEX edition_practical_parts_updated_by_idx ON public.edition_practical_parts (updated_by);

CREATE POLICY "Cons, the event team and the staff read an edition's Informatie" ON public.edition_practical_parts
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) <> 'none'::public.access) OR private.can_see_con(event_id)));

CREATE POLICY "The event team and Cons add to an edition's Informatie" ON public.edition_practical_parts
  FOR INSERT
  TO authenticated
  WITH
    CHECK
    ((((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (( SELECT
    private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access)) AND ((convention_part_id IS NULL) OR (EXISTS ( SELECT 1
   FROM (public.convention_practical_parts convention_part
     JOIN public.con_editions edition ON ((edition.convention_id = convention_part.convention_id)))
  WHERE ((convention_part.id = edition_practical_parts.convention_part_id) AND (edition.event_id = edition_practical_parts.event_id)))))));

CREATE POLICY "The event team and Cons remove from an edition's Informatie" ON public.edition_practical_parts
  FOR DELETE
  TO authenticated
  USING
    (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (( SELECT private.access_level('cons'::public.dashboard_module)
    AS access_level) = 'edit'::public.access)));

COMMENT ON POLICY "The event team and Cons add to an edition's Informatie" ON public.edition_practical_parts IS 'A row that changes a part of the convention must name a part of this edition''s own convention, so an edition never changes the Informatie of another convention.';

ALTER TABLE public.edition_practical_parts
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_check CHECK (convention_part_id IS NOT NULL OR title IS NOT NULL AND icon IS NOT NULL AND facts IS NOT NULL AND NOT is_hidden);

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_check1 CHECK (convention_part_id IS NULL OR is_hidden OR title IS NOT NULL AND icon IS NOT NULL AND facts IS NOT NULL);

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_convention_part_id_fkey FOREIGN KEY (convention_part_id) REFERENCES public.convention_practical_parts(id) ON DELETE CASCADE;

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_event_id_convention_part_id_key UNIQUE (event_id, convention_part_id);

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_facts_check CHECK (jsonb_typeof(facts) = 'array'::text AND jsonb_array_length(facts) <= 30);

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_pkey PRIMARY KEY (id);

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_title_check CHECK (char_length(TRIM(BOTH FROM title)) >= 1 AND char_length(TRIM(BOTH FROM title)) <= 60);

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.edition_practical_parts
  ADD CONSTRAINT edition_practical_parts_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT DELETE, SELECT ON public.edition_practical_parts TO authenticated;

GRANT INSERT ("position", convention_part_id, event_id, facts, icon, is_hidden, title) ON public.edition_practical_parts TO authenticated;