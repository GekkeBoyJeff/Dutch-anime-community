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

CREATE POLICY "Members read the signups of the events they see" ON public.signups
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.events EVENT
  WHERE (event.id = signups.event_id))));

COMMENT ON TABLE public.signups IS 'Who signed up for which event: with a spot, with an offer, or on the waiting list. Whoever is signed in and sees the event reads who comes, as on its page, so a row never holds the event''s exact address. There is no write grant: sign_up(), cancel_signup() and the functions that move the list write here, with the event locked while they count the spots so the last spot can only go to one member, and forgetting a member or the clean-up a year after the event is over takes rows away or takes their member out.';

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