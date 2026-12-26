-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.convention_agreements (
  id            bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  convention_id bigint                   NOT NULL,
  text          text                     NOT NULL,
  written_by    bigint                   DEFAULT private.current_member_id(),
  created_at    timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX convention_agreements_convention_id_idx ON public.convention_agreements (convention_id, created_at DESC);

CREATE INDEX convention_agreements_written_by_idx ON public.convention_agreements (written_by);

CREATE POLICY "Cons reads what was agreed" ON public.convention_agreements
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Cons writes down what was agreed" ON public.convention_agreements
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

COMMENT ON TABLE public.convention_agreements IS 'What was agreed with a convention, for Cons alone. A line is written once, under the name of whoever writes it: written_by comes from its default and is not in the insert grant, and there is no update or delete grant, so together the lines are the history of what was agreed.';

ALTER TABLE public.convention_agreements
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.convention_agreements
  ADD CONSTRAINT convention_agreements_pkey PRIMARY KEY (id);

ALTER TABLE public.convention_agreements
  ADD CONSTRAINT convention_agreements_text_check CHECK (char_length(TRIM(BOTH FROM text)) >= 1 AND char_length(TRIM(BOTH FROM text)) <= 1000);

ALTER TABLE public.convention_agreements
  ADD CONSTRAINT convention_agreements_convention_id_fkey FOREIGN KEY (convention_id) REFERENCES public.conventions(id) ON DELETE CASCADE;

ALTER TABLE public.convention_agreements
  ADD CONSTRAINT convention_agreements_written_by_fkey FOREIGN KEY (written_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT INSERT (convention_id, text) ON public.convention_agreements TO authenticated;

GRANT SELECT ON public.convention_agreements TO authenticated;