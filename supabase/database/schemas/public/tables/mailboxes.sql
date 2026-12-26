-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.mailboxes (
  id                bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  address           text                     NOT NULL,
  paused_until      timestamp with time zone,
  last_error        text,
  last_synced_at    timestamp with time zone,
  syncing_until     timestamp with time zone,
  old_mail_swept_on date
);

CREATE POLICY "Who may use a mailbox reads it" ON public.mailboxes
  FOR SELECT
  TO authenticated
  USING (private.can_use_mailbox(id));

COMMENT ON TABLE public.mailboxes IS 'DAC''s mailboxes that mail-sync keeps in step with the mail server. Who may use a mailbox (can_use_mailbox()) reads it; only a web developer gives it to someone, through set_mailbox_holders(). mail-sync (the secret key) changes only old_mail_swept_on directly; it adds the mailboxes of its own secrets and records each run only through start_mail_sync() and finish_mail_sync().';

COMMENT ON COLUMN public.mailboxes.address IS 'The address mail-sync signs in with: only DAC''s own domain, in lower case (mailboxes_address_check), so no mailbox outside DAC can be added.';

ALTER TABLE public.mailboxes
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mailboxes
  ADD CONSTRAINT mailboxes_address_check CHECK (address ~ '^[a-z0-9._-]+@dutchanimecommunity\.nl$'::text);

ALTER TABLE public.mailboxes
  ADD CONSTRAINT mailboxes_address_key UNIQUE (address);

ALTER TABLE public.mailboxes
  ADD CONSTRAINT mailboxes_last_error_check CHECK (char_length(last_error) <= 1000);

ALTER TABLE public.mailboxes
  ADD CONSTRAINT mailboxes_pkey PRIMARY KEY (id);

GRANT SELECT ON public.mailboxes TO authenticated;

GRANT SELECT ON public.mailboxes TO service_role;

GRANT UPDATE (old_mail_swept_on) ON public.mailboxes TO service_role;