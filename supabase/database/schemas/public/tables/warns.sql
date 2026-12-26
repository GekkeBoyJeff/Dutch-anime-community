-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.warns (
  id                  bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id           bigint                   NOT NULL,
  colour              public.warn_colour       NOT NULL,
  reason              text                     NOT NULL,
  given_by            bigint,
  created_at          timestamp with time zone DEFAULT now() NOT NULL,
  counts_until        timestamp with time zone NOT NULL,
  is_combined         boolean                  DEFAULT false NOT NULL,
  merged_into         bigint,
  revoked_at          timestamp with time zone,
  revoked_by          bigint,
  revoke_reason       text,
  discord_message_url text
);

CREATE INDEX warns_given_by_idx ON public.warns (given_by);

CREATE INDEX warns_member_id_idx ON public.warns (member_id);

CREATE INDEX warns_merged_into_idx ON public.warns (merged_into);

CREATE INDEX warns_revoked_by_idx ON public.warns (revoked_by);

CREATE TRIGGER log_moderation_step
  AFTER INSERT OR UPDATE ON public.warns
  FOR EACH ROW
  EXECUTE FUNCTION private.log_moderation_step();

CREATE POLICY "Leden reads warns" ON public.warns
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('members'::public.dashboard_module) AS access_level) <> 'none'::public.access));

COMMENT ON TABLE public.warns IS 'The warns of members, read by whoever may open Leden. There is no write grant: give_warn() and revoke_warn() write them, because a warn takes several steps that must happen together, and a member reads their own through my_warns().';

ALTER TABLE public.warns
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.warns
  ADD CONSTRAINT warns_check1 CHECK ((revoked_at IS NULL) = (revoke_reason IS NULL));

ALTER TABLE public.warns
  ADD CONSTRAINT warns_discord_message_url_check CHECK (discord_message_url ~ '^https://(ptb\.|canary\.)?discord(app)?\.com/channels/'::text);

ALTER TABLE public.warns
  ADD CONSTRAINT warns_given_by_fkey FOREIGN KEY (given_by) REFERENCES public.members(id);

ALTER TABLE public.warns
  ADD CONSTRAINT warns_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id);

ALTER TABLE public.warns
  ADD CONSTRAINT warns_pkey PRIMARY KEY (id);

ALTER TABLE public.warns
  ADD CONSTRAINT warns_merged_into_fkey FOREIGN KEY (merged_into) REFERENCES public.warns(id) ON DELETE SET NULL;

ALTER TABLE public.warns
  ADD CONSTRAINT warns_reason_check CHECK (char_length(reason) >= 1 AND char_length(reason) <= 200);

ALTER TABLE public.warns
  ADD CONSTRAINT warns_revoke_reason_check CHECK (char_length(revoke_reason) >= 1 AND char_length(revoke_reason) <= 200);

ALTER TABLE public.warns
  ADD CONSTRAINT warns_revoked_by_fkey FOREIGN KEY (revoked_by) REFERENCES public.members(id);

GRANT SELECT ON public.warns TO authenticated;

GRANT SELECT (colour, counts_until, id) ON public.warns TO service_role;