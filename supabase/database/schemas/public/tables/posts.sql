-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.posts (
  id              bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  kind            public.post_kind         NOT NULL,
  status          public.post_status       DEFAULT 'draft'::public.post_status NOT NULL,
  slug            text,
  title           text                     DEFAULT ''::text NOT NULL,
  intro           text                     DEFAULT ''::text NOT NULL,
  body            text                     DEFAULT ''::text NOT NULL,
  photo_path      text,
  event_id        bigint,
  is_with_partner boolean                  DEFAULT false NOT NULL,
  partner_name    text,
  partner_url     text,
  show_figures    boolean                  DEFAULT true NOT NULL,
  show_photos     boolean                  DEFAULT true NOT NULL,
  show_thanks     boolean                  DEFAULT true NOT NULL,
  figures         jsonb                    DEFAULT '[]'::jsonb NOT NULL,
  photo_paths     text[]                   DEFAULT '{}'::text[] NOT NULL,
  thanks_names    text[]                   DEFAULT '{}'::text[] NOT NULL,
  created_by      bigint                   DEFAULT private.current_member_id(),
  updated_at      timestamp with time zone DEFAULT now() NOT NULL,
  published_by    bigint,
  published_at    timestamp with time zone
);

CREATE INDEX posts_created_by_idx ON public.posts (created_by);

CREATE INDEX posts_event_id_idx ON public.posts (event_id);

CREATE INDEX posts_published_by_idx ON public.posts (published_by);

CREATE INDEX posts_status_published_at_idx ON public.posts (status, published_at DESC);

CREATE TRIGGER log_post_published
  AFTER INSERT OR UPDATE OF status ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION private.log_post_published();

CREATE TRIGGER touch_post
  BEFORE UPDATE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION private.touch_post();

CREATE POLICY "Inhoud changes posts" ON public.posts
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Inhoud reads posts" ON public.posts
  FOR SELECT
  TO authenticated
  USING (((status = 'published'::public.post_status) OR (( SELECT private.access_level('content'::public.dashboard_module) AS access_level) <> 'none'::public.access)));

CREATE POLICY "Inhoud writes posts" ON public.posts
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The site reads published posts" ON public.posts
  FOR SELECT
  TO anon
  USING ((status = 'published'::public.post_status));

COMMENT ON TABLE public.posts IS 'The posts of the site. anon reads only published posts, never a draft or an ended partnership, and the status, the address and who published are in no insert or update grant, so only publish_post() sets them and only the nightly end_expired_posts() ends a partnership. A photo never starts with a scheme such as javascript: and a partner''s link always starts with https:// (the checks on photo_path, photo_paths and partner_url), because the site shows them as a picture and a link.';

ALTER TABLE public.posts
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.posts
  ADD CONSTRAINT posts_body_check CHECK (char_length(body) <= 20000);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_check CHECK (kind = 'news'::public.post_kind OR NOT is_with_partner);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_check1 CHECK (status = 'draft'::public.post_status OR slug IS NOT NULL AND published_at IS NOT NULL);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.posts
  ADD CONSTRAINT posts_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.posts
  ADD CONSTRAINT posts_figures_check CHECK (jsonb_typeof(figures) = 'array'::text);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_figures_shape CHECK (private.are_post_figures_valid(figures));

ALTER TABLE public.posts
  ADD CONSTRAINT posts_intro_check CHECK (char_length(intro) <= 160);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_partner_name_check CHECK (char_length(partner_name) >= 1 AND char_length(partner_name) <= 100);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_partner_url_check CHECK (partner_url ~ '^https://'::text AND char_length(partner_url) <= 300);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_photo_path_check CHECK (char_length(photo_path) >= 1 AND char_length(photo_path) <= 300 AND photo_path !~* '^[a-z][a-z0-9+.-]*:'::text);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_photo_paths_check CHECK (cardinality(photo_paths) <= 100 AND array_to_string(photo_paths, ' '::text) !~* '(^| )[a-z][a-z0-9+.-]*:'::text);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_pkey PRIMARY KEY (id);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_published_by_fkey FOREIGN KEY (published_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.posts
  ADD CONSTRAINT posts_slug_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text AND char_length(slug) <= 80);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_slug_key UNIQUE (slug);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_thanks_names_check CHECK (cardinality(thanks_names) <= 60);

ALTER TABLE public.posts
  ADD CONSTRAINT posts_title_check CHECK (char_length(title) <= 150);

GRANT SELECT ON public.posts TO anon;

GRANT INSERT
  (body, event_id, figures, intro, is_with_partner, kind, partner_name, partner_url, photo_path, photo_paths, show_figures, show_photos, show_thanks, thanks_names, title)
  ON public.posts TO authenticated;

GRANT SELECT ON public.posts TO authenticated;

GRANT UPDATE (body, event_id, figures, intro, is_with_partner, partner_name, partner_url, photo_path, photo_paths, show_figures, show_photos, show_thanks, thanks_names, title)
  ON public.posts TO authenticated;