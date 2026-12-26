-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.form_messages (
  id             bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at     timestamp with time zone DEFAULT now() NOT NULL,
  topic          public.message_topic     NOT NULL,
  page           text                     NOT NULL,
  name           text                     NOT NULL,
  email          text                     NOT NULL,
  message        text                     NOT NULL,
  read_at        timestamp with time zone,
  subject        text                     NOT NULL,
  fields         jsonb                    DEFAULT '[]'::jsonb NOT NULL,
  archived_at    timestamp with time zone,
  discord_handle text,
  form_name      text
);

CREATE INDEX form_messages_created_at_idx ON public.form_messages (created_at DESC);

CREATE INDEX form_messages_email_created_at_idx ON public.form_messages (email, created_at);

CREATE TRIGGER notify_new_form
  AFTER INSERT ON public.form_messages
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_new_form();

CREATE TRIGGER read_form_replies
  AFTER UPDATE OF read_at ON public.form_messages
  FOR EACH ROW
  WHEN (old.read_at IS NULL AND new.read_at IS NOT NULL)
  EXECUTE FUNCTION private.read_form_replies();

CREATE POLICY "The Oyabun marks forms read or archived" ON public.form_messages
  FOR UPDATE
  TO authenticated
  USING (( SELECT private.can_use_forms() AS can_use_forms))
  WITH CHECK (( SELECT private.can_use_forms() AS can_use_forms));

CREATE POLICY "The Oyabun reads forms" ON public.form_messages
  FOR SELECT
  TO authenticated
  USING (( SELECT private.can_use_forms() AS can_use_forms));

CREATE POLICY "The Oyabun removes forms" ON public.form_messages
  FOR DELETE
  TO authenticated
  USING (( SELECT private.can_use_forms() AS can_use_forms));

COMMENT ON TABLE public.form_messages IS 'The forms sent from the site. There is no insert grant, so the site writes one only through submit_form_message(), and only who may use the forms (can_use_forms(), the oyabun alone) reads, marks and removes them.';

ALTER TABLE public.form_messages
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_discord_handle_check CHECK (discord_handle ~ '^[a-z0-9_.]{2,32}$'::text);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_email_check CHECK (char_length(email) >= 3 AND char_length(email) <= 254 AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_fields_check CHECK (jsonb_typeof(fields) = 'array'::text);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_form_name_check CHECK (char_length(form_name) >= 1 AND char_length(form_name) <= 80);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_message_check CHECK (char_length(message) >= 1 AND char_length(message) <= 5000);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 100);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_page_check CHECK (page ~ '^/[a-z0-9/_-]{0,99}$'::text);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_pkey PRIMARY KEY (id);

ALTER TABLE public.form_messages
  ADD CONSTRAINT form_messages_subject_check CHECK (char_length(subject) >= 1 AND char_length(subject) <= 200);

GRANT DELETE, SELECT ON public.form_messages TO authenticated;

GRANT UPDATE (archived_at, read_at) ON public.form_messages TO authenticated;