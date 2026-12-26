-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.push_subscriptions (
  id          bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id   bigint                   DEFAULT private.current_member_id() NOT NULL,
  endpoint    text                     NOT NULL,
  p256dh_key  text                     NOT NULL,
  auth_secret text                     NOT NULL,
  created_at  timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX push_subscriptions_member_id_idx ON public.push_subscriptions (member_id);

CREATE POLICY "Members add their own push subscriptions" ON public.push_subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

CREATE POLICY "Members read their own push subscriptions" ON public.push_subscriptions
  FOR SELECT
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

CREATE POLICY "Members remove their own push subscriptions" ON public.push_subscriptions
  FOR DELETE
  TO authenticated
  USING ((member_id = ( SELECT private.current_member_id() AS current_member_id)));

COMMENT ON TABLE public.push_subscriptions IS 'A member''s Web Push subscriptions: one per browser or phone that gets their pushes. A member reads, adds and removes only their own; send-push (the secret key) reads them to send a push and removes one the push service reports as gone, and nothing more.';

ALTER TABLE public.push_subscriptions
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.push_subscriptions
  ADD CONSTRAINT push_subscriptions_endpoint_key UNIQUE (endpoint);

ALTER TABLE public.push_subscriptions
  ADD CONSTRAINT push_subscriptions_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

ALTER TABLE public.push_subscriptions
  ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id);

GRANT DELETE, SELECT ON public.push_subscriptions TO authenticated;

GRANT INSERT (auth_secret, endpoint, p256dh_key) ON public.push_subscriptions TO authenticated;

GRANT DELETE ON public.push_subscriptions TO service_role;

GRANT SELECT (auth_secret, endpoint, id, member_id, p256dh_key) ON public.push_subscriptions TO service_role;