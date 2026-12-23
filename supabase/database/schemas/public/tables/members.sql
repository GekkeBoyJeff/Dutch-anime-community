CREATE TABLE public.members (
  id                     bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  discord_id             text                     NOT NULL,
  auth_user_id           uuid,
  discord_name           text                     NOT NULL,
  discord_handle         text                     NOT NULL,
  discord_avatar_url     text,
  rank                   public.member_rank       DEFAULT 'member'::public.member_rank NOT NULL,
  rank_synced_at         timestamp with time zone,
  in_server              boolean                  DEFAULT false NOT NULL,
  display_name           text,
  favourite_anime        text,
  card_photo             public.card_photo        DEFAULT 'discord'::public.card_photo NOT NULL,
  show_on_thank_you_wall boolean                  DEFAULT false NOT NULL,
  card_token             uuid                     DEFAULT gen_random_uuid() NOT NULL,
  created_at             timestamp with time zone DEFAULT now() NOT NULL,
  joined_at              timestamp with time zone,
  last_seen_at           timestamp with time zone,
  card_photo_url         text                     GENERATED ALWAYS AS (
CASE card_photo
    WHEN 'discord'::public.card_photo THEN discord_avatar_url
    WHEN 'amelia_waving'::public.card_photo THEN '/media/amelia-zwaait.webp'::text
    WHEN 'amelia_hugging'::public.card_photo THEN '/media/amelia-knuffel.webp'::text
    WHEN 'amelia_peeking'::public.card_photo THEN '/media/amelia-gluurt.webp'::text
    WHEN 'amelia_drinking'::public.card_photo THEN '/media/amelia-sapje.webp'::text
    WHEN 'amelia_painting'::public.card_photo THEN '/media/amelia-schildert.webp'::text
    WHEN 'amelia_picnicking'::public.card_photo THEN '/media/amelia-picknick.webp'::text
    WHEN 'amelia_christmas'::public.card_photo THEN '/media/amelia-kerst.webp'::text
    ELSE NULL::text
END) STORED,
  about                  text,
  deleted_at             timestamp with time zone,
  shows_in_who_goes      boolean                  DEFAULT false NOT NULL,
  answered_card_steps    public.card_step[]       DEFAULT '{}'::public.card_step[] NOT NULL
);

CREATE TRIGGER cancel_signups_of_deleted_account
  AFTER UPDATE OF auth_user_id ON public.members
  FOR EACH ROW
  WHEN (old.auth_user_id IS NOT NULL AND new.auth_user_id IS NULL)
  EXECUTE FUNCTION private.cancel_signups_of_deleted_account();

CREATE TRIGGER clear_bank_details_of_deleted_account
  AFTER UPDATE OF auth_user_id ON public.members
  FOR EACH ROW
  WHEN (old.auth_user_id IS NOT NULL AND new.auth_user_id IS NULL)
  EXECUTE FUNCTION private.clear_bank_details_of_deleted_account();

CREATE TRIGGER keep_deleted_member_without_rank
  BEFORE UPDATE OF rank, deleted_at ON public.members
  FOR EACH ROW
  WHEN (new.deleted_at IS NOT NULL)
  EXECUTE FUNCTION private.keep_deleted_member_without_rank();

CREATE TRIGGER refuse_thank_you_wall_without_support
  BEFORE UPDATE OF show_on_thank_you_wall ON public.members
  FOR EACH ROW
  WHEN (new.show_on_thank_you_wall AND NOT old.show_on_thank_you_wall)
  EXECUTE FUNCTION private.refuse_thank_you_wall_without_support();

CREATE POLICY "Beheer reads every member" ON public.members
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('manage'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Members read themselves; Leden reads everyone" ON public.members
  FOR SELECT
  TO authenticated
  USING (((auth_user_id = ( SELECT auth.uid() AS uid)) OR (( SELECT private.access_level('members'::public.dashboard_module) AS access_level) <> 'none'::public.access)));

CREATE POLICY "Members update their own profile" ON public.members
  FOR UPDATE
  TO authenticated
  USING ((auth_user_id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((auth_user_id = ( SELECT auth.uid() AS uid)));

ALTER TABLE public.members
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.members
  ADD CONSTRAINT members_about_check CHECK (char_length(about) >= 1 AND char_length(about) <= 280);

ALTER TABLE public.members
  ADD CONSTRAINT members_auth_user_id_fkey FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.members
  ADD CONSTRAINT members_auth_user_id_key UNIQUE (auth_user_id);

ALTER TABLE public.members
  ADD CONSTRAINT members_card_token_key UNIQUE (card_token);

ALTER TABLE public.members
  ADD CONSTRAINT members_discord_id_check CHECK (discord_id ~ '^[0-9]{17,20}$'::text);

ALTER TABLE public.members
  ADD CONSTRAINT members_discord_id_key UNIQUE (discord_id);

ALTER TABLE public.members
  ADD CONSTRAINT members_display_name_check CHECK (char_length(display_name) >= 1 AND char_length(display_name) <= 50);

ALTER TABLE public.members
  ADD CONSTRAINT members_favourite_anime_check CHECK (char_length(favourite_anime) >= 1 AND char_length(favourite_anime) <= 100);

ALTER TABLE public.members
  ADD CONSTRAINT members_pkey PRIMARY KEY (id);

GRANT SELECT
  (about, answered_card_steps, auth_user_id, card_photo, card_photo_url, created_at, deleted_at, discord_avatar_url, discord_handle, discord_id, discord_name, display_name,
  favourite_anime, id, in_server, joined_at, last_seen_at, rank, rank_synced_at, show_on_thank_you_wall, shows_in_who_goes) ON public.members TO authenticated;

GRANT UPDATE (about, answered_card_steps, card_photo, display_name, favourite_anime, show_on_thank_you_wall, shows_in_who_goes) ON public.members TO authenticated;

GRANT SELECT (auth_user_id, discord_id, id) ON public.members TO service_role;

GRANT UPDATE (discord_avatar_url, discord_handle, discord_name, in_server, rank, rank_synced_at) ON public.members TO service_role;