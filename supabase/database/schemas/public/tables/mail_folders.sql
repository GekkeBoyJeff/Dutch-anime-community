-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.mail_folders (
  id             bigint                  GENERATED ALWAYS AS IDENTITY NOT NULL,
  mailbox_id     bigint                  NOT NULL,
  role           public.mail_folder_role NOT NULL,
  path           text                    NOT NULL,
  uid_validity   text,
  last_uid       bigint,
  highest_modseq text,
  message_count  integer
);

CREATE POLICY "Who may use the mailbox reads its folders" ON public.mail_folders
  FOR SELECT
  TO authenticated
  USING (private.can_use_mailbox(mailbox_id));

COMMENT ON TABLE public.mail_folders IS 'The folders of a mailbox on the mail server, read by whoever may use the mailbox; only mail-sync (the secret key) writes them.';

ALTER TABLE public.mail_folders
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mail_folders
  ADD CONSTRAINT mail_folders_highest_modseq_check CHECK (highest_modseq ~ '^[0-9]{1,20}$'::text);

ALTER TABLE public.mail_folders
  ADD CONSTRAINT mail_folders_mailbox_id_id_key UNIQUE (mailbox_id, id);

ALTER TABLE public.mail_folders
  ADD CONSTRAINT mail_folders_mailbox_id_role_key UNIQUE (mailbox_id, ROLE);

ALTER TABLE public.mail_folders
  ADD CONSTRAINT mail_folders_path_check CHECK (char_length(path) >= 1 AND char_length(path) <= 300);

ALTER TABLE public.mail_folders
  ADD CONSTRAINT mail_folders_pkey PRIMARY KEY (id);

ALTER TABLE public.mail_folders
  ADD CONSTRAINT mail_folders_uid_validity_check CHECK (uid_validity ~ '^[0-9]{1,20}$'::text);

ALTER TABLE public.mail_folders
  ADD CONSTRAINT mail_folders_mailbox_id_fkey FOREIGN KEY (mailbox_id) REFERENCES public.mailboxes(id) ON DELETE CASCADE;

GRANT SELECT ON public.mail_folders TO authenticated;

GRANT INSERT, SELECT, UPDATE ON public.mail_folders TO service_role;