CREATE TABLE public.audit_log (
  id                bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at        timestamp with time zone DEFAULT now() NOT NULL,
  actor_member_id   bigint,
  action            text                     NOT NULL,
  subject_member_id bigint,
  details           jsonb                    DEFAULT '{}'::jsonb NOT NULL,
  module            public.dashboard_module  GENERATED ALWAYS AS (private.audit_action_module(action)) STORED NOT NULL
);

CREATE TRIGGER refuse_audit_log_change
  BEFORE DELETE OR UPDATE ON public.audit_log
  FOR EACH ROW
  EXECUTE FUNCTION private.refuse_audit_log_change();

CREATE TRIGGER refuse_audit_log_truncate
  BEFORE TRUNCATE ON public.audit_log
  FOR EACH STATEMENT
  EXECUTE FUNCTION private.refuse_audit_log_change();

CREATE POLICY "Beheer reads the audit log" ON public.audit_log
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('manage'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Leden reads the moderation steps" ON public.audit_log
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) <> 'none'::public.access) AND (module = 'members'::public.dashboard_module)));

COMMENT ON COLUMN public.audit_log.module IS 'The dashboard module the step belongs to, generated from its action by private.audit_action_module().';

ALTER TABLE public.audit_log
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.audit_log
  ADD CONSTRAINT audit_log_pkey PRIMARY KEY (id);

GRANT SELECT ON public.audit_log TO authenticated;