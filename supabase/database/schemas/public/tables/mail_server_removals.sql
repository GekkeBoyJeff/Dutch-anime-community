-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.mail_server_removals (
  id           bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  mailbox_id   bigint NOT NULL,
  folder_id    bigint NOT NULL,
  uid          bigint NOT NULL,
  uid_validity text
);

ALTER TABLE public.mail_server_removals
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mail_server_removals
  ADD CONSTRAINT mail_server_removals_mailbox_id_folder_id_fkey FOREIGN KEY (mailbox_id, folder_id) REFERENCES public.mail_folders(mailbox_id, id) ON DELETE CASCADE;

ALTER TABLE public.mail_server_removals
  ADD CONSTRAINT mail_server_removals_pkey PRIMARY KEY (id);

GRANT DELETE, INSERT, SELECT ON public.mail_server_removals TO service_role;