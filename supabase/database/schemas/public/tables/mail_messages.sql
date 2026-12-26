-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.mail_messages (
  id                  bigint                       GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at          timestamp with time zone     DEFAULT now() NOT NULL,
  direction           public.mail_direction        NOT NULL,
  topic               public.message_topic,
  message_id          text,
  in_reply_to         text,
  imap_uid            bigint,
  from_address        text                         NOT NULL,
  from_name           text,
  to_address          text                         NOT NULL,
  subject             text                         DEFAULT ''::text NOT NULL,
  body                text                         DEFAULT ''::text NOT NULL,
  sent_or_received_at timestamp with time zone     DEFAULT now() NOT NULL,
  read_at             timestamp with time zone,
  sent_at             timestamp with time zone,
  send_error          text,
  form_message_id     bigint,
  reply_to_mail_id    bigint,
  sent_by             bigint,
  mailbox_id          bigint                       NOT NULL,
  conversation_id     bigint                       NOT NULL,
  reference_ids       text[]                       DEFAULT '{}'::text[] NOT NULL,
  folder_id           bigint,
  is_seen_on_server   boolean,
  has_no_sent_copy    boolean                      DEFAULT false NOT NULL,
  closing             text,
  html                text,
  delivery_problem    public.mail_delivery_problem,
  delivery_note       text,
  cc_addresses        text[]                       DEFAULT '{}'::text[] NOT NULL,
  bcc_addresses       text[]                       DEFAULT '{}'::text[] NOT NULL
);

CREATE INDEX mail_messages_conversation_id_idx ON public.mail_messages (conversation_id, sent_or_received_at);

CREATE INDEX mail_messages_form_message_id_idx ON public.mail_messages (form_message_id);

CREATE INDEX mail_messages_inbox_idx ON public.mail_messages (direction, sent_or_received_at DESC);

CREATE INDEX mail_messages_reply_to_mail_id_idx ON public.mail_messages (reply_to_mail_id);

CREATE INDEX mail_messages_sent_by_idx ON public.mail_messages (sent_by);

CREATE INDEX mail_messages_waiting_idx ON public.mail_messages (created_at)
  WHERE direction = 'out'::public.mail_direction AND sent_at IS NULL;

CREATE TRIGGER notify_new_mail
  AFTER INSERT ON public.mail_messages
  FOR EACH ROW
  WHEN (new.direction = 'in'::public.mail_direction)
  EXECUTE FUNCTION private.notify_new_mail();

CREATE TRIGGER put_mail_in_conversation
  BEFORE INSERT ON public.mail_messages
  FOR EACH ROW
  WHEN (new.direction = 'in'::public.mail_direction)
  EXECUTE FUNCTION private.put_mail_in_conversation();

CREATE TRIGGER queue_mail_server_removal
  AFTER DELETE ON public.mail_messages
  FOR EACH ROW
  EXECUTE FUNCTION private.queue_mail_server_removal();

CREATE TRIGGER request_mail_sync_for_new_answer
  AFTER INSERT ON public.mail_messages
  FOR EACH ROW
  WHEN (new.direction = 'out'::public.mail_direction AND new.sent_at IS NULL AND new.send_error IS NULL)
  EXECUTE FUNCTION private.request_mail_sync_for_answer();

CREATE TRIGGER request_mail_sync_for_resent_answer
  AFTER UPDATE OF send_error ON public.mail_messages
  FOR EACH ROW
  WHEN (new.direction = 'out'::public.mail_direction AND new.sent_at IS NULL AND old.send_error IS NOT NULL AND new.send_error IS NULL)
  EXECUTE FUNCTION private.request_mail_sync_for_answer();

CREATE TRIGGER set_mail_topic
  BEFORE INSERT OR UPDATE OF subject ON public.mail_messages
  FOR EACH ROW
  EXECUTE FUNCTION private.set_mail_topic();

CREATE TRIGGER update_mail_conversation
  AFTER INSERT ON public.mail_messages
  FOR EACH ROW
  EXECUTE FUNCTION private.update_mail_conversation();

CREATE POLICY "The Oyabun reads the mail of a form's conversation" ON public.mail_messages
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.can_use_forms() AS can_use_forms) AND (EXISTS ( SELECT 1
   FROM public.mail_conversations conversation
  WHERE ((conversation.id = mail_messages.conversation_id) AND (conversation.form_message_id IS NOT NULL))))));

CREATE POLICY "Who may use the mailbox marks its mail read" ON public.mail_messages
  FOR UPDATE
  TO authenticated
  USING (((direction = 'in'::public.mail_direction) AND private.can_use_mailbox(mailbox_id)))
  WITH CHECK (((direction = 'in'::public.mail_direction) AND private.can_use_mailbox(mailbox_id)));

CREATE POLICY "Who may use the mailbox reads its mail" ON public.mail_messages
  FOR SELECT
  TO authenticated
  USING (private.can_use_mailbox(mailbox_id));

COMMENT ON TABLE public.mail_messages IS 'The mail of DAC''s mailboxes, read by whoever may use the mailbox, who only marks what came in read or unread (the column grant). There is no insert grant for the browser: mail-sync (the secret key) stores what the mail server holds, and reply_to_message() and send_new_mail() write an answer only for whoever may answer it.';

COMMENT ON POLICY "The Oyabun reads the mail of a form's conversation" ON public.mail_messages IS 'This policy lets who may use the forms read the answers to a form and the replies to it by mail, and no other mail of the mailbox; other mail they read only when they may use that mailbox. The policy looks at the conversation, never at mail_messages itself, which would make the policy call itself.';

ALTER TABLE public.mail_messages
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_bcc_addresses_check CHECK (cardinality(bcc_addresses) <= 20);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_bcc_only_out CHECK (direction = 'out'::public.mail_direction OR cardinality(bcc_addresses) = 0);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_body_check CHECK (char_length(body) <= 200000);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_cc_addresses_check CHECK (cardinality(cc_addresses) <= 50);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_closing_check CHECK (char_length(closing) <= 2500);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.mail_conversations(id) ON DELETE CASCADE;

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_delivery_note_check CHECK (char_length(delivery_note) <= 1000);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_folder_fkey FOREIGN KEY (mailbox_id, folder_id) REFERENCES public.mail_folders(mailbox_id, id) ON DELETE SET NULL (folder_id);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_folder_id_imap_uid_key UNIQUE (folder_id, imap_uid);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_form_message_id_fkey FOREIGN KEY (form_message_id) REFERENCES public.form_messages(id) ON DELETE CASCADE;

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_from_address_check CHECK (char_length(from_address) >= 3 AND char_length(from_address) <= 320);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_from_name_check CHECK (char_length(from_name) <= 200);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_html_check CHECK (char_length(html) <= 200000);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_in_reply_to_check CHECK (char_length(in_reply_to) <= 1000);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_mailbox_id_message_id_key UNIQUE (mailbox_id, message_id);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_message_id_check CHECK (char_length(message_id) <= 1000);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_pkey PRIMARY KEY (id);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_reference_ids_check CHECK (cardinality(reference_ids) <= 100);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_reply_to_mail_id_fkey FOREIGN KEY (reply_to_mail_id) REFERENCES public.mail_messages(id) ON DELETE SET NULL;

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_send_error_check CHECK (char_length(send_error) <= 1000);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_subject_check CHECK (char_length(subject) <= 1000);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_to_address_check CHECK (char_length(to_address) >= 3 AND char_length(to_address) <= 320);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_mailbox_id_fkey FOREIGN KEY (mailbox_id) REFERENCES public.mailboxes(id);

ALTER TABLE public.mail_messages
  ADD CONSTRAINT mail_messages_sent_by_fkey FOREIGN KEY (sent_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT SELECT ON public.mail_messages TO authenticated;

GRANT UPDATE (read_at) ON public.mail_messages TO authenticated;

GRANT INSERT, SELECT ON public.mail_messages TO service_role;

GRANT UPDATE (folder_id, imap_uid, is_seen_on_server, message_id, read_at, send_error, sent_at) ON public.mail_messages TO service_role;