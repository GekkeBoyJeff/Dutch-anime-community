-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.notifications (
  id         bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id  bigint                   NOT NULL,
  kind       public.notification_kind NOT NULL,
  title      text                     NOT NULL,
  body       text,
  href       text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  read_at    timestamp with time zone,
  event_id   bigint
);

CREATE INDEX notifications_event_id_idx ON public.notifications (event_id);

CREATE INDEX notifications_member_id_created_at_idx ON public.notifications (member_id, created_at DESC);

CREATE TRIGGER send_push_for_notification
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION private.send_push_for_notification();

CREATE POLICY "Members mark their own notifications as read" ON public.notifications
  FOR UPDATE
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)))
  WITH CHECK ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

CREATE POLICY "Members read their own notifications" ON public.notifications
  FOR SELECT
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

COMMENT ON TABLE public.notifications IS 'Messages for one member, under the bell. Only functions and triggers of this database write them, as their owner: there is no insert grant. A member reads only their own and only marks one read (the column grant on read_at), and send-push (the secret key) only reads what it pushes.';

ALTER TABLE public.notifications
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);

GRANT SELECT ON public.notifications TO authenticated;

GRANT UPDATE (read_at) ON public.notifications TO authenticated;

GRANT SELECT (body, href, id, kind, member_id, title) ON public.notifications TO service_role;