-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.member_links (
  id                  bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id           bigint                   NOT NULL,
  other_member_id     bigint                   NOT NULL,
  kind                public.link_kind         NOT NULL,
  note                text                     NOT NULL,
  added_by            bigint                   DEFAULT private.current_member_id(),
  created_at          timestamp with time zone DEFAULT now() NOT NULL,
  discord_message_url text
);

CREATE INDEX member_links_added_by_idx ON public.member_links (added_by);

CREATE INDEX member_links_member_id_idx ON public.member_links (member_id);

CREATE INDEX member_links_other_member_id_idx ON public.member_links (other_member_id);

CREATE TRIGGER log_moderation_step
  AFTER INSERT OR DELETE ON public.member_links
  FOR EACH ROW
  EXECUTE FUNCTION private.log_moderation_step();

CREATE POLICY "Leden adds koppelingen under their own name" ON public.member_links
  FOR INSERT
  TO authenticated
  WITH
    CHECK
    (((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (added_by = ( SELECT private.current_member_id() AS
    current_member_id))));

CREATE POLICY "Leden reads koppelingen" ON public.member_links
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Leden removes koppelingen" ON public.member_links
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) = 'edit'::public.access));

COMMENT ON TABLE public.member_links IS 'Context between two members, shown at both. Leden reads them; with edit access a member adds one, always under their own name (added_by comes from its default and is not in the insert grant), and removes one.';

ALTER TABLE public.member_links
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.member_links
  ADD CONSTRAINT member_links_check CHECK (member_id <> other_member_id);

ALTER TABLE public.member_links
  ADD CONSTRAINT member_links_discord_message_url_check CHECK (discord_message_url ~ '^https://(ptb\.|canary\.)?discord(app)?\.com/channels/'::text);

ALTER TABLE public.member_links
  ADD CONSTRAINT member_links_note_check CHECK (char_length(note) >= 1 AND char_length(note) <= 1000);

ALTER TABLE public.member_links
  ADD CONSTRAINT member_links_pkey PRIMARY KEY (id);

ALTER TABLE public.member_links
  ADD CONSTRAINT member_links_added_by_fkey FOREIGN KEY (added_by) REFERENCES public.members(id);

ALTER TABLE public.member_links
  ADD CONSTRAINT member_links_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id);

ALTER TABLE public.member_links
  ADD CONSTRAINT member_links_other_member_id_fkey FOREIGN KEY (other_member_id) REFERENCES public.members(id);

GRANT DELETE, SELECT ON public.member_links TO authenticated;

GRANT INSERT (discord_message_url, kind, member_id, note, other_member_id) ON public.member_links TO authenticated;