-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.bans (
  id              bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id       bigint                   NOT NULL,
  reason          text                     NOT NULL,
  also_in_discord boolean                  DEFAULT true NOT NULL,
  banned_by       bigint,
  created_at      timestamp with time zone DEFAULT now() NOT NULL,
  lifted_at       timestamp with time zone
);

CREATE INDEX bans_banned_by_idx ON public.bans (banned_by);

CREATE INDEX bans_member_id_idx ON public.bans (member_id);

CREATE UNIQUE INDEX bans_one_standing_per_member_idx ON public.bans (member_id)
  WHERE lifted_at IS NULL;

CREATE TRIGGER log_moderation_step
  AFTER INSERT OR UPDATE ON public.bans
  FOR EACH ROW
  EXECUTE FUNCTION private.log_moderation_step();

CREATE POLICY "Leden reads bans" ON public.bans
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) <> 'none'::public.access));

COMMENT ON TABLE public.bans IS 'The bans of members, read by whoever may open Leden. Only ban_member() adds one, amelia-webhook (the secret key) only fills in lifted_at when Amelia reports an unban, and remove_expired_data(), every night, deletes a lifted ban once its member''s moderation is no longer kept (moderation_is_kept()). A member reads their own standing ban through my_ban().';

ALTER TABLE public.bans
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bans
  ADD CONSTRAINT bans_pkey PRIMARY KEY (id);

ALTER TABLE public.bans
  ADD CONSTRAINT bans_reason_check CHECK (char_length(reason) >= 1 AND char_length(reason) <= 200);

ALTER TABLE public.bans
  ADD CONSTRAINT bans_banned_by_fkey FOREIGN KEY (banned_by) REFERENCES public.members(id);

ALTER TABLE public.bans
  ADD CONSTRAINT bans_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id);

GRANT SELECT ON public.bans TO authenticated;

GRANT SELECT (id, lifted_at, member_id) ON public.bans TO service_role;

GRANT UPDATE (lifted_at) ON public.bans TO service_role;