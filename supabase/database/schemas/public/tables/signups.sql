-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.signups (
  id               bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id         bigint                   NOT NULL,
  member_id        bigint,
  status           public.signup_status     NOT NULL,
  created_at       timestamp with time zone DEFAULT now() NOT NULL,
  offer_expires_at timestamp with time zone
);

CREATE INDEX signups_event_id_status_idx ON public.signups (event_id, status, created_at);

CREATE INDEX signups_member_id_idx ON public.signups (member_id);

CREATE INDEX signups_offer_expires_at_idx ON public.signups (offer_expires_at)
  WHERE offer_expires_at IS NOT NULL;

CREATE TRIGGER notify_event_full
  AFTER INSERT OR UPDATE OF status ON public.signups
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_event_full();

CREATE POLICY "Members read their own signups; the event team reads every one" ON public.signups
  FOR SELECT
  TO authenticated
  USING
    (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR ((member_id = ( SELECT private.current_member_id() AS
    current_member_id)) AND (EXISTS ( SELECT 1
   FROM public.events EVENT
  WHERE (event.id = signups.event_id))))));

COMMENT ON TABLE public.signups IS 'Who signed up for which event: with a spot, with an offer, or on the waiting list. A member reads their own sign-ups and the event team every one (the select policy); anyone else who sees the event counts the list through list_signups(), which leaves out whose sign-up it is. A row never holds the event''s exact address. There is no write grant: sign_up(), cancel_signup() and the functions that move the list write here, with the event locked while they count the spots so the last spot can only go to one member, and forgetting a member or the clean-up a year after the event is over takes rows away or takes their member out.';

COMMENT ON POLICY "Members read their own signups; the event team reads every one" ON public.signups IS 'Who goes is for the event team, whose Aanmeldingen lists it: anyone with a Discord account can sign in, and a member id on another member''s sign-up names them wherever that member hosts or made an event. A member reads only their own sign-ups, of an event they see; everyone counts the list through list_signups().';

ALTER TABLE public.signups
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.signups
  ADD CONSTRAINT signups_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.signups
  ADD CONSTRAINT signups_event_id_member_id_key UNIQUE (event_id, member_id);

ALTER TABLE public.signups
  ADD CONSTRAINT signups_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

ALTER TABLE public.signups
  ADD CONSTRAINT signups_offer_has_deadline CHECK ((status::text = 'offered'::text) = (offer_expires_at IS NOT NULL));

ALTER TABLE public.signups
  ADD CONSTRAINT signups_pkey PRIMARY KEY (id);

GRANT SELECT ON public.signups TO authenticated;