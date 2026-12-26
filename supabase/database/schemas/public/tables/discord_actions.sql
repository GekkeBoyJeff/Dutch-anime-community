-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.discord_actions (
  id            bigint                     GENERATED ALWAYS AS IDENTITY NOT NULL,
  kind          public.discord_action_kind NOT NULL,
  discord_id    text                       NOT NULL,
  reason        text                       NOT NULL,
  warn_id       bigint,
  ban_id        bigint,
  created_at    timestamp with time zone   DEFAULT now() NOT NULL,
  done_at       timestamp with time zone,
  failed_reason text
);

CREATE INDEX discord_actions_ban_id_idx ON public.discord_actions (ban_id);

CREATE INDEX discord_actions_open_idx ON public.discord_actions (created_at)
  WHERE done_at IS NULL;

CREATE INDEX discord_actions_warn_id_idx ON public.discord_actions (warn_id);

COMMENT ON TABLE public.discord_actions IS 'The queue of DMs and bans that Amelia does in Discord, with the secret key: she reads it and marks an action done or failed, and nothing more. Nobody reads or writes it from the browser; only give_warn() and ban_member() add to it.';

ALTER TABLE public.discord_actions
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.discord_actions
  ADD CONSTRAINT discord_actions_ban_id_fkey FOREIGN KEY (ban_id) REFERENCES public.bans(id) ON DELETE CASCADE;

ALTER TABLE public.discord_actions
  ADD CONSTRAINT discord_actions_discord_id_check CHECK (discord_id ~ '^[0-9]{17,20}$'::text);

ALTER TABLE public.discord_actions
  ADD CONSTRAINT discord_actions_pkey PRIMARY KEY (id);

ALTER TABLE public.discord_actions
  ADD CONSTRAINT discord_actions_warn_id_fkey FOREIGN KEY (warn_id) REFERENCES public.warns(id) ON DELETE CASCADE;

GRANT SELECT ON public.discord_actions TO service_role;

GRANT UPDATE (done_at, failed_reason) ON public.discord_actions TO service_role;