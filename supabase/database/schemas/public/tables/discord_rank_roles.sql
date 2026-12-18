CREATE TABLE public.discord_rank_roles (
  discord_role_id   text               NOT NULL,
  rank              public.member_rank NOT NULL,
  discord_role_name text
);

ALTER TABLE public.discord_rank_roles
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.discord_rank_roles
  ADD CONSTRAINT discord_rank_roles_discord_role_id_check CHECK (discord_role_id ~ '^[0-9]{17,20}$'::text);

ALTER TABLE public.discord_rank_roles
  ADD CONSTRAINT discord_rank_roles_pkey PRIMARY KEY (discord_role_id);

GRANT SELECT ON public.discord_rank_roles TO service_role;