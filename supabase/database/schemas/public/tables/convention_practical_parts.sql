CREATE TABLE public.convention_practical_parts (
  id            bigint                     GENERATED ALWAYS AS IDENTITY NOT NULL,
  convention_id bigint                     NOT NULL,
  "position"    integer                    DEFAULT 0 NOT NULL,
  title         text                       NOT NULL,
  facts         jsonb                      DEFAULT '[]'::jsonb NOT NULL,
  is_for_staff  boolean                    DEFAULT false NOT NULL,
  updated_by    bigint                     DEFAULT private.current_member_id(),
  updated_at    timestamp with time zone   DEFAULT now() NOT NULL,
  icon          public.practical_part_icon DEFAULT 'info'::public.practical_part_icon NOT NULL
);

CREATE INDEX convention_practical_parts_convention_id_idx ON public.convention_practical_parts (convention_id, "position");

CREATE INDEX convention_practical_parts_updated_by_idx ON public.convention_practical_parts (updated_by);

CREATE TRIGGER touch_practical_part
  BEFORE UPDATE ON public.convention_practical_parts
  FOR EACH ROW
  EXECUTE FUNCTION private.touch_practical_part();

CREATE POLICY "Cons adds parts to Praktisch" ON public.convention_practical_parts
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons changes parts of Praktisch" ON public.convention_practical_parts
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons reads Praktisch; the event team and the staff read the par" ON public.convention_practical_parts
  FOR SELECT
  TO authenticated
  USING
    (((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) <> 'none'::public.access) OR (is_for_staff AND ((( SELECT
    private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR private.is_convention_staff(convention_id)))));

CREATE POLICY "Cons removes parts of Praktisch" ON public.convention_practical_parts
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

ALTER TABLE public.convention_practical_parts
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.convention_practical_parts
  ADD CONSTRAINT convention_practical_parts_facts_check CHECK (jsonb_typeof(facts) = 'array'::text AND jsonb_array_length(facts) <= 30);

ALTER TABLE public.convention_practical_parts
  ADD CONSTRAINT convention_practical_parts_pkey PRIMARY KEY (id);

ALTER TABLE public.convention_practical_parts
  ADD CONSTRAINT convention_practical_parts_title_check CHECK (char_length(TRIM(BOTH FROM title)) >= 1 AND char_length(TRIM(BOTH FROM title)) <= 60);

ALTER TABLE public.convention_practical_parts
  ADD CONSTRAINT convention_practical_parts_convention_id_fkey FOREIGN KEY (convention_id) REFERENCES public.conventions(id) ON DELETE CASCADE;

ALTER TABLE public.convention_practical_parts
  ADD CONSTRAINT convention_practical_parts_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT DELETE, SELECT ON public.convention_practical_parts TO authenticated;

GRANT INSERT ("position", convention_id, facts, icon, is_for_staff, title) ON public.convention_practical_parts TO authenticated;

GRANT UPDATE ("position", facts, icon, is_for_staff, title) ON public.convention_practical_parts TO authenticated;