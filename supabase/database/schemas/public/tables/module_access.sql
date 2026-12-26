-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON TABLE public.module_access IS 'The access per module for every rank and every internal role: the RLS policies that go by module access (through access_level()), the menu and the buttons all read it, so a change here works at once. Only Beheer reads the table itself and the browser has no write grant, so from the browser a cell changes only through save_module_access(); everyone else reads their own access through my_access() and what their internal roles open through my_role_access(). Berichten has no cells (module_access_has_no_messages): may_open_messages() is its access.';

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