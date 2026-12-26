-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.pages (
  id               bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  path             text                     NOT NULL,
  title            text                     NOT NULL,
  icon             text                     DEFAULT 'file'::text NOT NULL,
  live_version_id  bigint,
  created_by       bigint                   DEFAULT private.current_member_id(),
  created_at       timestamp with time zone DEFAULT now() NOT NULL,
  description      text,
  share_image_path text,
  is_visible       boolean                  DEFAULT true NOT NULL,
  old_paths        text[]                   DEFAULT '{}'::text[] NOT NULL,
  active_menu_url  text
);

CREATE INDEX pages_created_by_idx ON public.pages (created_by);

CREATE INDEX pages_live_version_id_idx ON public.pages (live_version_id);

CREATE TRIGGER deploy_after_page_delete
  AFTER DELETE ON public.pages
  FOR EACH STATEMENT
  EXECUTE FUNCTION private.deploy_after_page_delete();

CREATE POLICY "Inhoud reads pages" ON public.pages
  FOR SELECT
  TO authenticated
  USING (((live_version_id IS NOT NULL) OR (( SELECT private.access_level('content'::public.dashboard_module) AS access_level) <> 'none'::public.access)));

CREATE POLICY "The site reads live pages" ON public.pages
  FOR SELECT
  TO anon
  USING ((live_version_id IS NOT NULL));

CREATE POLICY "The web developer adds pages" ON public.pages
  FOR INSERT
  TO authenticated
  WITH CHECK (( SELECT private.is_web_developer() AS is_web_developer));

CREATE POLICY "The web developer removes pages, except Home" ON public.pages
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.is_web_developer() AS is_web_developer) AND (path <> '/'::text)));

COMMENT ON TABLE public.pages IS 'The pages of the site. Only a web developer adds or removes one, because that changes the menu and the addresses, and Home is never removed. anon, which the build of the site reads with, sees only pages that are live, and no role may update a page: only approve_page_version() sets its live version and the settings that go live, so a page never goes live without a web developer.';

ALTER TABLE public.pages
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.pages
  ADD CONSTRAINT pages_active_menu_url_check CHECK (active_menu_url IS NULL OR active_menu_url ~ '^/'::text AND char_length(active_menu_url) <= 300);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.pages
  ADD CONSTRAINT pages_description_check CHECK (char_length(description) >= 1 AND char_length(description) <= 160);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_home_check CHECK (path <> '/'::text OR is_visible);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_icon_check CHECK (char_length(icon) >= 1 AND char_length(icon) <= 40);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_live_version_id_fkey FOREIGN KEY (live_version_id) REFERENCES public.page_versions(id);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_old_paths_check CHECK (cardinality(old_paths) <= 20);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_path_check CHECK (private.is_page_address(path));

ALTER TABLE public.pages
  ADD CONSTRAINT pages_path_key UNIQUE (path);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_pkey PRIMARY KEY (id);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_share_image_path_check
    CHECK (char_length(share_image_path) >= 1 AND char_length(share_image_path) <= 300 AND share_image_path !~* '^[a-z][a-z0-9+.-]*:'::text);

ALTER TABLE public.pages
  ADD CONSTRAINT pages_title_check CHECK (char_length(title) >= 1 AND char_length(title) <= 100);

GRANT SELECT (active_menu_url, description, icon, id, is_visible, live_version_id, old_paths, path, share_image_path, title) ON public.pages TO anon;

GRANT DELETE, SELECT ON public.pages TO authenticated;

GRANT INSERT (icon, path, title) ON public.pages TO authenticated;