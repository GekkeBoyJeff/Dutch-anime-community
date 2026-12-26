-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.page_versions (
  id               bigint                     GENERATED ALWAYS AS IDENTITY NOT NULL,
  page_id          bigint                     NOT NULL,
  blocks           jsonb                      DEFAULT '[]'::jsonb NOT NULL,
  status           public.page_version_status DEFAULT 'draft'::public.page_version_status NOT NULL,
  message          text,
  return_message   text,
  edited_by        bigint                     DEFAULT private.current_member_id(),
  edited_at        timestamp with time zone   DEFAULT now() NOT NULL,
  sent_by          bigint,
  sent_at          timestamp with time zone,
  decided_by       bigint,
  decided_at       timestamp with time zone,
  title            text                       NOT NULL,
  path             text                       NOT NULL,
  description      text,
  share_image_path text,
  is_visible       boolean                    NOT NULL,
  navigation       jsonb,
  footer           jsonb,
  active_menu_url  text
);

CREATE INDEX page_versions_decided_by_idx ON public.page_versions (decided_by);

CREATE INDEX page_versions_edited_by_idx ON public.page_versions (edited_by);

CREATE INDEX page_versions_page_id_idx ON public.page_versions (page_id);

CREATE INDEX page_versions_sent_by_idx ON public.page_versions (sent_by);

CREATE UNIQUE INDEX page_versions_one_open_idx ON public.page_versions (page_id)
  WHERE status = ANY (ARRAY['draft'::public.page_version_status, 'waiting'::public.page_version_status, 'returned'::public.page_version_status]);

CREATE TRIGGER check_page_version_change
  BEFORE INSERT OR UPDATE OF blocks, title, path, description, share_image_path, is_visible, navigation, footer, active_menu_url ON public.page_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.check_page_version_change();

CREATE TRIGGER log_page_version_approved
  AFTER UPDATE OF status ON public.page_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.log_page_version_approved();

CREATE POLICY "Inhoud changes an open version" ON public.page_versions
  FOR UPDATE
  TO authenticated
  USING
    (((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (status = ANY (ARRAY['draft'::public.page_version_status,
    'waiting'::public.page_version_status, 'returned'::public.page_version_status]))))
  WITH
    CHECK
    (((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (status = ANY (ARRAY['draft'::public.page_version_status,
    'waiting'::public.page_version_status, 'returned'::public.page_version_status]))));

CREATE POLICY "Inhoud starts a draft" ON public.page_versions
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Inhoud reads versions" ON public.page_versions
  FOR SELECT
  TO authenticated
  USING (((EXISTS ( SELECT 1
   FROM public.pages page
  WHERE (page.live_version_id = page_versions.id))) OR (( SELECT private.access_level('content'::public.dashboard_module) AS access_level) <> 'none'::public.access)));

CREATE POLICY "The site reads live versions" ON public.page_versions
  FOR SELECT
  TO anon
  USING ((EXISTS ( SELECT 1
   FROM public.pages page
  WHERE (page.live_version_id = page_versions.id))));

COMMENT ON TABLE public.page_versions IS 'Every version of a page: the open one being edited or waiting, the live one and the ones before it. Inhoud with edit access writes a version while it is open, but its status is in no insert or update grant, so sending, approving and sending back go only through their functions; anon reads only the live version of a page, never a draft.';

ALTER TABLE public.page_versions
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_active_menu_url_check CHECK (active_menu_url IS NULL OR active_menu_url ~ '^/'::text AND char_length(active_menu_url) <= 300);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_blocks_check CHECK (jsonb_typeof(blocks) = 'array'::text);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_description_check CHECK (char_length(description) >= 1 AND char_length(description) <= 160);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_edited_by_fkey FOREIGN KEY (edited_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_footer_check CHECK (footer IS NULL OR jsonb_typeof(footer) = 'object'::text);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_message_check CHECK (char_length(message) >= 1 AND char_length(message) <= 1000);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_navigation_check CHECK (navigation IS NULL OR jsonb_typeof(navigation) = 'object'::text);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_path_check CHECK (private.is_page_address(path));

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_pkey PRIMARY KEY (id);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_return_message_check CHECK (char_length(return_message) >= 1 AND char_length(return_message) <= 1000);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_sent_by_fkey FOREIGN KEY (sent_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_share_image_path_check
    CHECK (char_length(share_image_path) >= 1 AND char_length(share_image_path) <= 300 AND share_image_path !~* '^[a-z][a-z0-9+.-]*:'::text);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_title_check CHECK (char_length(title) >= 1 AND char_length(title) <= 40);

ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.pages(id) ON DELETE CASCADE;

GRANT SELECT (blocks, footer, id, navigation, page_id, status) ON public.page_versions TO anon;

GRANT INSERT (active_menu_url, blocks, description, footer, is_visible, navigation, page_id, path, share_image_path, title) ON public.page_versions TO authenticated;

GRANT SELECT ON public.page_versions TO authenticated;

GRANT UPDATE (active_menu_url, blocks, description, footer, is_visible, navigation, path, share_image_path, title) ON public.page_versions TO authenticated;