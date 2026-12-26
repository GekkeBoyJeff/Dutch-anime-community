-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.mail_attachments (
  id              bigint  GENERATED ALWAYS AS IDENTITY NOT NULL,
  mail_message_id bigint  NOT NULL,
  file_name       text    NOT NULL,
  content_type    text    NOT NULL,
  size_bytes      integer NOT NULL,
  part            text,
  storage_path    text,
  content_id      text
);

CREATE INDEX mail_attachments_mail_message_id_idx ON public.mail_attachments (mail_message_id);

CREATE POLICY "Who reads a mail reads its files" ON public.mail_attachments
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.mail_messages mail
  WHERE (mail.id = mail_attachments.mail_message_id))));

COMMENT ON TABLE public.mail_attachments IS 'The files of a mail: a part of a mail on the mail server, or a file of an answer in the private bucket mail-answer-files until it is sent. Whoever may read the mail reads its files, so the policies on mail_messages decide in one place.';

COMMENT ON COLUMN public.mail_attachments.storage_path IS 'A file of an answer, in the private bucket mail-answer-files until the answer has its copy in the mailbox''s Sent folder; then the file becomes a part of that mail and this is emptied. It is in the folder of the member who uploaded it while they may answer mail (can_answer_mail()), and whoever may read the answer reads the file. No browser replaces or removes a file in that bucket.';

ALTER TABLE public.mail_attachments
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_content_id_check CHECK (char_length(content_id) >= 1 AND char_length(content_id) <= 998);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_content_type_check CHECK (char_length(content_type) >= 1 AND char_length(content_type) <= 200);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_file_name_check CHECK (char_length(file_name) >= 1 AND char_length(file_name) <= 300);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_part_check CHECK (part ~ '^[0-9]+(\.[0-9]+)*$'::text);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_part_or_storage_path CHECK ((part IS NULL) <> (storage_path IS NULL));

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_pkey PRIMARY KEY (id);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_size_bytes_check CHECK (size_bytes >= 0);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_storage_path_check CHECK (char_length(storage_path) >= 1 AND char_length(storage_path) <= 500);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_storage_path_key UNIQUE (storage_path);

ALTER TABLE public.mail_attachments
  ADD CONSTRAINT mail_attachments_mail_message_id_fkey FOREIGN KEY (mail_message_id) REFERENCES public.mail_messages(id) ON DELETE CASCADE;

GRANT SELECT ON public.mail_attachments TO authenticated;

GRANT INSERT, SELECT ON public.mail_attachments TO service_role;

GRANT UPDATE (part, storage_path) ON public.mail_attachments TO service_role;