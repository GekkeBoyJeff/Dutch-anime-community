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

COMMENT ON TABLE public.members IS 'One row per person from the DAC Discord server that the dashboard knows; the Discord ID is their identity, so warns, notes and bans stay on it when someone deletes their account. A member reads their own row and changes only their own profile fields (the update policy and the column grants). The secret key itself reads only id, discord_id and auth_user_id and changes only the rank and the Discord fields, which it brings from Discord; new rows come only from save_member_file(), which only the secret key may call, and from the sign-in trigger link_member_to_auth_user(), both running as their owner.';

COMMENT ON COLUMN public.members.show_on_thank_you_wall IS 'Off until the member turns it on: a name is on the public Thank you wall only by their own choice, and only for who gave on Ko-fi (refuse_thank_you_wall_without_support()).';

COMMENT ON COLUMN public.members.card_token IS 'The random code behind the QR on the member card, scanned at the stand: random, so nobody can guess another''s. It is in no grant, not even for Leden, because whoever knows it can present that card; a member reads their own through my_card_token(), and a removed site account gets a new one, which makes the old QR worthless.';

COMMENT ON COLUMN public.members.about IS 'The member''s own words on their card, which the public site shows for team members (team_members()), so only they change them: the column grant lets a signed-in user change this column, and the update policy allows it only on their own row. Removing their site account wipes them.';

COMMENT ON COLUMN public.members.shows_in_who_goes IS 'Whether who_goes() shows the member''s first name and card photo at the events they signed up for, on the public site. Off until the member turns it on, on their own row.';

COMMENT ON POLICY "Beheer reads every member" ON public.members IS 'Beheer gives roles, so it sees who members are. Policies on one table add up, so this stands beside the policy that lets Leden read everyone; the column grants still keep card_token out of reach.';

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