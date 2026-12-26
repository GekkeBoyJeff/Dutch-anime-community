-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.member_internal_roles (
  member_id     bigint                   NOT NULL,
  internal_role public.internal_role     NOT NULL,
  granted_by    bigint                   DEFAULT private.current_member_id(),
  granted_at    timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX member_internal_roles_granted_by_idx ON public.member_internal_roles (granted_by);

CREATE TRIGGER keep_own_manage_access
  BEFORE DELETE ON public.member_internal_roles
  FOR EACH ROW
  EXECUTE FUNCTION private.keep_own_manage_access();

CREATE TRIGGER log_internal_role_change
  AFTER INSERT OR DELETE ON public.member_internal_roles
  FOR EACH ROW
  EXECUTE FUNCTION private.log_internal_role_change();

CREATE TRIGGER notify_internal_role_given
  AFTER INSERT ON public.member_internal_roles
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_internal_role_given();

CREATE POLICY "Beheer gives roles; only the oyabun gives web_developer" ON public.member_internal_roles
  FOR INSERT
  TO authenticated
  WITH
    CHECK
    (((( SELECT private.access_level('manage'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (granted_by = ( SELECT private.current_member_id() AS
    current_member_id)) AND ((internal_role <> 'web_developer'::public.internal_role) OR (( SELECT private.current_rank() AS current_rank) = 'oyabun'::public.member_rank))));

CREATE POLICY "Beheer takes roles away; only the oyabun takes web_developer" ON public.member_internal_roles
  FOR DELETE
  TO authenticated
  USING
    (((( SELECT private.access_level('manage'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND ((internal_role <> 'web_developer'::public.internal_role) OR
    (( SELECT private.current_rank() AS current_rank) = 'oyabun'::public.member_rank))));

CREATE POLICY "Members read their own roles; Beheer reads all" ON public.member_internal_roles
  FOR SELECT
  TO authenticated
  USING
    (((member_id = ( SELECT private.current_member_id() AS current_member_id)) OR (( SELECT private.access_level('manage'::public.dashboard_module) AS access_level) <>
    'none'::public.access)));

COMMENT ON TABLE public.member_internal_roles IS 'The internal roles a member holds on top of their rank. The policies let Beheer with edit access give and take them, always under its own name (granted_by is not in the insert grant), and let only the oyabun give or take web_developer, because a web developer adds and removes the pages of the site and approves what goes live. Removing a site account (remove_site_account(), through delete_my_account() or the nightly clean-up) takes away all of that member''s roles past these policies, web_developer included.';

ALTER TABLE public.member_internal_roles
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.member_internal_roles
  ADD CONSTRAINT member_internal_roles_pkey PRIMARY KEY (member_id, internal_role);

ALTER TABLE public.member_internal_roles
  ADD CONSTRAINT member_internal_roles_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.member_internal_roles
  ADD CONSTRAINT member_internal_roles_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.member_internal_roles TO authenticated;

GRANT INSERT (internal_role, member_id) ON public.member_internal_roles TO authenticated;