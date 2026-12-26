-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.notification_preferences (
  member_id bigint                   DEFAULT private.current_member_id() NOT NULL,
  kind      public.notification_kind NOT NULL,
  push      boolean                  NOT NULL
);

CREATE POLICY "Members add their own notification preferences" ON public.notification_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

CREATE POLICY "Members change their own notification preferences" ON public.notification_preferences
  FOR UPDATE
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)))
  WITH CHECK ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

CREATE POLICY "Members read their own notification preferences" ON public.notification_preferences
  FOR SELECT
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

COMMENT ON TABLE public.notification_preferences IS 'Which kinds of notification a member wants as a push. A member reads, adds and changes only their own, and send-push (the secret key) only reads them.';

ALTER TABLE public.notification_preferences
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.notification_preferences
  ADD CONSTRAINT notification_preferences_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

ALTER TABLE public.notification_preferences
  ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (member_id, kind);

GRANT INSERT (kind, push) ON public.notification_preferences TO authenticated;

GRANT SELECT ON public.notification_preferences TO authenticated;

GRANT UPDATE (push) ON public.notification_preferences TO authenticated;

GRANT SELECT (kind, member_id, push) ON public.notification_preferences TO service_role;