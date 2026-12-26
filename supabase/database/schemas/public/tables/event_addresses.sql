-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.event_addresses (
  event_id bigint NOT NULL,
  address  text   NOT NULL
);

CREATE TRIGGER notify_changed_address
  AFTER UPDATE OF address ON public.event_addresses
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_changed_address();

CREATE POLICY "The event team adds an address" ON public.event_addresses
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The event team changes an address" ON public.event_addresses
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The event team removes an address" ON public.event_addresses
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Signed-up members and the event team read the address" ON public.event_addresses
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (EXISTS ( SELECT 1
   FROM public.signups signup
  WHERE
    ((signup.event_id = event_addresses.event_id) AND (signup.member_id = ( SELECT private.current_member_id() AS current_member_id)) AND (signup.status =
    'signed_up'::public.signup_status))))));

COMMENT ON TABLE public.event_addresses IS 'The exact address of an event, in a table of its own so RLS can hide it: only a member with a spot (not on the waiting list) and the event team read it, and anon never does. An event without a row here has no address beyond its place.';

ALTER TABLE public.event_addresses
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.event_addresses
  ADD CONSTRAINT event_addresses_address_check CHECK (char_length(address) >= 1 AND char_length(address) <= 200);

ALTER TABLE public.event_addresses
  ADD CONSTRAINT event_addresses_pkey PRIMARY KEY (event_id);

ALTER TABLE public.event_addresses
  ADD CONSTRAINT event_addresses_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.event_addresses TO authenticated;

GRANT INSERT (address, event_id) ON public.event_addresses TO authenticated;

GRANT UPDATE (address) ON public.event_addresses TO authenticated;