CREATE TABLE public.module_access (
  id            bigint                  GENERATED ALWAYS AS IDENTITY NOT NULL,
  rank          public.member_rank,
  internal_role public.internal_role,
  module        public.dashboard_module NOT NULL,
  access        public.access           NOT NULL
);

CREATE TRIGGER log_module_access_change
  AFTER UPDATE ON public.module_access
  FOR EACH ROW
  EXECUTE FUNCTION private.log_module_access_change();

CREATE TRIGGER protect_fixed_access_cells
  BEFORE INSERT OR DELETE OR UPDATE ON public.module_access
  FOR EACH ROW
  EXECUTE FUNCTION private.protect_fixed_access_cells();

CREATE POLICY "Beheer reads the access table" ON public.module_access
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('manage'::public.dashboard_module) AS access_level) <> 'none'::public.access));

ALTER TABLE public.module_access
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.module_access
  ADD CONSTRAINT module_access_check CHECK (num_nonnulls(rank, internal_role) = 1);

ALTER TABLE public.module_access
  ADD CONSTRAINT module_access_has_no_messages CHECK (module <> 'messages'::public.dashboard_module);

ALTER TABLE public.module_access
  ADD CONSTRAINT module_access_pkey PRIMARY KEY (id);

ALTER TABLE public.module_access
  ADD CONSTRAINT module_access_rank_internal_role_module_key UNIQUE NULLS NOT DISTINCT (rank, internal_role, module);

GRANT SELECT ON public.module_access TO authenticated;