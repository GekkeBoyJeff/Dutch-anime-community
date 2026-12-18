CREATE TABLE public.mailbox_holders (
  mailbox_id bigint NOT NULL,
  member_id  bigint NOT NULL
);

CREATE INDEX mailbox_holders_member_id_idx ON public.mailbox_holders (member_id);

CREATE POLICY "Web developers read who holds each mailbox" ON public.mailbox_holders
  FOR SELECT
  TO authenticated
  USING (( SELECT private.is_web_developer() AS is_web_developer));

ALTER TABLE public.mailbox_holders
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mailbox_holders
  ADD CONSTRAINT mailbox_holders_pkey PRIMARY KEY (mailbox_id, member_id);

ALTER TABLE public.mailbox_holders
  ADD CONSTRAINT mailbox_holders_mailbox_id_fkey FOREIGN KEY (mailbox_id) REFERENCES public.mailboxes(id) ON DELETE CASCADE;

ALTER TABLE public.mailbox_holders
  ADD CONSTRAINT mailbox_holders_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

GRANT SELECT ON public.mailbox_holders TO authenticated;