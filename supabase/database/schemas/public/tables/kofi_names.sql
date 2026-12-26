-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.kofi_names (
  name      text                     NOT NULL,
  member_id bigint                   NOT NULL,
  linked_by bigint                   DEFAULT private.current_member_id(),
  linked_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX kofi_names_linked_by_idx ON public.kofi_names (linked_by);

CREATE INDEX kofi_names_member_id_idx ON public.kofi_names (member_id);

CREATE POLICY "Geld links Ko-fi names" ON public.kofi_names
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Geld re-links Ko-fi names" ON public.kofi_names
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Geld reads Ko-fi names" ON public.kofi_names
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) <> 'none'::public.access));

COMMENT ON TABLE public.kofi_names IS 'Which member a Ko-fi name belongs to, for their supporter tier and the Thank you wall; only Geld reads and links them.';

ALTER TABLE public.kofi_names
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.kofi_names
  ADD CONSTRAINT kofi_names_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 100);

ALTER TABLE public.kofi_names
  ADD CONSTRAINT kofi_names_pkey PRIMARY KEY (name);

ALTER TABLE public.kofi_names
  ADD CONSTRAINT kofi_names_linked_by_fkey FOREIGN KEY (linked_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.kofi_names
  ADD CONSTRAINT kofi_names_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id);

GRANT INSERT (member_id, name) ON public.kofi_names TO authenticated;

GRANT SELECT ON public.kofi_names TO authenticated;

GRANT UPDATE (member_id) ON public.kofi_names TO authenticated;