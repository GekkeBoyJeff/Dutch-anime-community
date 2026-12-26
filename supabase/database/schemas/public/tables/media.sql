-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.media (
  id          bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  path        text                     NOT NULL,
  file_name   text                     NOT NULL,
  alt         text,
  event_id    bigint,
  uploaded_by bigint                   DEFAULT private.current_member_id(),
  created_at  timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX media_created_at_idx ON public.media (created_at DESC);

CREATE INDEX media_event_id_idx ON public.media (event_id);

CREATE INDEX media_uploaded_by_idx ON public.media (uploaded_by);

CREATE TRIGGER refuse_removing_used_media
  BEFORE DELETE ON public.media
  FOR EACH ROW
  EXECUTE FUNCTION private.refuse_removing_used_media();

CREATE POLICY "Inhoud adds media" ON public.media
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Inhoud changes media" ON public.media
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Inhoud reads media" ON public.media
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Inhoud removes media" ON public.media
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

COMMENT ON TABLE public.media IS 'The photos and files the site uses, uploaded under Inhoud › Media. Only Inhoud reads and edits the rows and anon has no grant on them: the files are served from the public bucket media, and a page or a post holds the address of each photo it shows.';

COMMENT ON COLUMN public.media.path IS 'The path of the file in the public bucket media, under a random name, so a photo nobody used yet cannot be found without its path; or a file of the site itself, starting with /. It never starts with a scheme such as javascript: (media_path_check), because the site puts it in a picture.';

ALTER TABLE public.media
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.media
  ADD CONSTRAINT media_alt_check CHECK (char_length(alt) >= 1 AND char_length(alt) <= 300);

ALTER TABLE public.media
  ADD CONSTRAINT media_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.media
  ADD CONSTRAINT media_file_name_check CHECK (char_length(file_name) >= 1 AND char_length(file_name) <= 200);

ALTER TABLE public.media
  ADD CONSTRAINT media_path_check CHECK (char_length(path) >= 1 AND char_length(path) <= 300 AND path !~* '^[a-z][a-z0-9+.-]*:'::text);

ALTER TABLE public.media
  ADD CONSTRAINT media_path_key UNIQUE (path);

ALTER TABLE public.media
  ADD CONSTRAINT media_pkey PRIMARY KEY (id);

ALTER TABLE public.media
  ADD CONSTRAINT media_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT DELETE, SELECT ON public.media TO authenticated;

GRANT INSERT (alt, event_id, file_name, path) ON public.media TO authenticated;

GRANT UPDATE (alt, event_id) ON public.media TO authenticated;