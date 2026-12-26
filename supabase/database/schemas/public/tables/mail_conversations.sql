-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.mail_conversations (
  id              bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  mailbox_id      bigint                   NOT NULL,
  subject         text                     DEFAULT ''::text NOT NULL,
  contact_address text                     NOT NULL,
  contact_name    text,
  last_message_at timestamp with time zone DEFAULT now() NOT NULL,
  archived_at     timestamp with time zone,
  form_message_id bigint
);

CREATE INDEX mail_conversations_mailbox_id_idx ON public.mail_conversations (mailbox_id, last_message_at DESC);

CREATE POLICY "The Oyabun reads the conversations of forms" ON public.mail_conversations
  FOR SELECT
  TO authenticated
  USING (((form_message_id IS NOT NULL) AND ( SELECT private.can_use_forms() AS can_use_forms)));

CREATE POLICY "Who may use the mailbox archives its conversations" ON public.mail_conversations
  FOR UPDATE
  TO authenticated
  USING (((form_message_id IS NULL) AND private.can_use_mailbox(mailbox_id)))
  WITH CHECK (((form_message_id IS NULL) AND private.can_use_mailbox(mailbox_id)));

CREATE POLICY "Who may use the mailbox deletes its conversations" ON public.mail_conversations
  FOR DELETE
  TO authenticated
  USING (((form_message_id IS NULL) AND private.can_use_mailbox(mailbox_id)));

CREATE POLICY "Who may use the mailbox reads its conversations" ON public.mail_conversations
  FOR SELECT
  TO authenticated
  USING (private.can_use_mailbox(mailbox_id));

COMMENT ON TABLE public.mail_conversations IS 'The conversations of a mailbox, read by whoever may use it; there is no insert grant, so only the database makes them: for a mail that comes in outside a known conversation, for the first answer to a form (reply_to_message()) and for a new mail (send_new_mail()). The conversation of a form belongs to its form: who may use the forms reads it with the form, and whoever may use the mailbox reads it but can neither archive nor delete it.';

ALTER TABLE public.mail_conversations
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mail_conversations
  ADD CONSTRAINT mail_conversations_contact_address_check CHECK (char_length(contact_address) >= 3 AND char_length(contact_address) <= 320);

ALTER TABLE public.mail_conversations
  ADD CONSTRAINT mail_conversations_contact_name_check CHECK (char_length(contact_name) <= 200);

ALTER TABLE public.mail_conversations
  ADD CONSTRAINT mail_conversations_form_message_id_fkey FOREIGN KEY (form_message_id) REFERENCES public.form_messages(id) ON DELETE CASCADE;

ALTER TABLE public.mail_conversations
  ADD CONSTRAINT mail_conversations_form_message_id_key UNIQUE (form_message_id);

ALTER TABLE public.mail_conversations
  ADD CONSTRAINT mail_conversations_pkey PRIMARY KEY (id);

ALTER TABLE public.mail_conversations
  ADD CONSTRAINT mail_conversations_subject_check CHECK (char_length(subject) <= 1000);

ALTER TABLE public.mail_conversations
  ADD CONSTRAINT mail_conversations_mailbox_id_fkey FOREIGN KEY (mailbox_id) REFERENCES public.mailboxes(id);

GRANT DELETE, SELECT ON public.mail_conversations TO authenticated;

GRANT UPDATE (archived_at) ON public.mail_conversations TO authenticated;

GRANT SELECT ON public.mail_conversations TO service_role;

GRANT UPDATE (archived_at) ON public.mail_conversations TO service_role;