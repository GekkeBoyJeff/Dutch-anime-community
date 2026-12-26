-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON TABLE public.audit_log IS 'The changes of module access and internal roles, the moderation steps (warns, bans, notes and links), and from money, events, content, surveys and apps only a claim paid, an event or post published, a page version approved, a survey sent and a notification the oyabun sent; for the Logboek of Beheer and Leden. Rows come only from functions of this database that run as their owner (the log triggers, and send_announcement(), which has no row of its own to hang a trigger on): no role has an insert, update or delete grant, and refuse_audit_log_change() refuses every change and every removal of a step younger than two years, so the log proves what happened. No foreign keys on purpose, so a step outlives the members it names.';

COMMENT ON COLUMN public.audit_log.module IS 'The dashboard module the step belongs to, generated from its action by private.audit_action_module().';

ALTER TABLE public.audit_log
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.audit_log
  ADD CONSTRAINT audit_log_pkey PRIMARY KEY (id);

GRANT SELECT ON public.audit_log TO authenticated;