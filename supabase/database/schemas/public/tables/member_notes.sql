-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.member_notes (
  id          bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id   bigint                   NOT NULL,
  body        text                     NOT NULL,
  written_by  bigint                   DEFAULT private.current_member_id(),
  created_at  timestamp with time zone DEFAULT now() NOT NULL,
  archived_at timestamp with time zone,
  archived_by bigint
);

CREATE INDEX member_notes_archived_by_idx ON public.member_notes (archived_by);

CREATE INDEX member_notes_member_id_idx ON public.member_notes (member_id);

CREATE INDEX member_notes_written_by_idx ON public.member_notes (written_by);

CREATE TRIGGER log_moderation_step
  AFTER INSERT ON public.member_notes
  FOR EACH ROW
  EXECUTE FUNCTION private.log_moderation_step();

CREATE TRIGGER log_note_removed
  AFTER DELETE OR UPDATE ON public.member_notes
  FOR EACH ROW
  EXECUTE FUNCTION private.log_note_removed();

CREATE POLICY "Leden adds notes under their own name" ON public.member_notes
  FOR INSERT
  TO authenticated
  WITH
    CHECK
    (((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (written_by = ( SELECT private.current_member_id() AS
    current_member_id))));

CREATE POLICY "Leden reads notes" ON public.member_notes
  FOR SELECT
  TO authenticated
  USING
    (((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) <> 'none'::public.access) AND ((archived_at IS NULL) OR ( SELECT
    private.can_delete_notes() AS can_delete_notes))));

COMMENT ON TABLE public.member_notes IS 'Notes about a member, by a moderator, read by whoever may open Leden; an archived note only by those who delete notes for good (can_delete_notes()). Leden with edit access adds one, always under their own name: written_by comes from its default and is not in the insert grant. There is no update or delete grant, so from the browser a note is removed only through remove_member_note(); remove_expired_data(), every night, deletes notes once their member''s moderation is no longer kept (moderation_is_kept()).';

ALTER TABLE public.member_notes
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.member_notes
  ADD CONSTRAINT member_notes_archived_together CHECK ((archived_at IS NULL) = (archived_by IS NULL));

ALTER TABLE public.member_notes
  ADD CONSTRAINT member_notes_body_check CHECK (char_length(body) >= 1 AND char_length(body) <= 2000);

ALTER TABLE public.member_notes
  ADD CONSTRAINT member_notes_pkey PRIMARY KEY (id);

ALTER TABLE public.member_notes
  ADD CONSTRAINT member_notes_archived_by_fkey FOREIGN KEY (archived_by) REFERENCES public.members(id);

ALTER TABLE public.member_notes
  ADD CONSTRAINT member_notes_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id);

ALTER TABLE public.member_notes
  ADD CONSTRAINT member_notes_written_by_fkey FOREIGN KEY (written_by) REFERENCES public.members(id);

GRANT INSERT (body, member_id) ON public.member_notes TO authenticated;

GRANT SELECT ON public.member_notes TO authenticated;