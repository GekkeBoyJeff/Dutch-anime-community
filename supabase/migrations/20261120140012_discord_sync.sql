-- What the Edge Function discord-sync needs. Right after someone signs in with Discord, that function asks
-- the DAC Discord server (through Amelia, the DAC bot) which roles the member has there, turns those roles
-- into a DAC rank, and writes the rank and the Discord details to their members row.
--
-- The function writes with the secret key, which runs as the role service_role. service_role skips RLS,
-- but it still needs a GRANT for every table and column it touches, and the first migration gave it
-- nothing on purpose ("the secret key gets its grants together with the Edge Functions that use it").
-- So this migration grants exactly what discord-sync reads and writes, and no more.


-- ---------------------------------------------------------------------------------------------------
-- 1. Which Discord role stands for which rank
-- ---------------------------------------------------------------------------------------------------

-- One row per Discord role that gives a DAC rank. Kept in a table so the owner can change it without code:
-- in Supabase Studio (Table Editor › discord_rank_roles) add a row with the role's ID (in Discord: Server
-- Settings › Roles › right-click a role › Copy Role ID, with Developer Mode on) and pick the rank.
--
-- A member with none of these roles is a 'member'. A member with several gets the highest: the order of
-- the member_rank type (member < stand_staff < event_manager < trial_yakuza < yakuza < head_yakuza <
-- oyabun). While the table is empty, discord-sync changes nothing, so filling in the secrets before the
-- table cannot turn the Oyabun into a member.
create table public.discord_rank_roles (
	-- A Discord role ID (a "snowflake"): 17 to 20 digits, as text because it does not fit a JavaScript number.
	discord_role_id text primary key check (discord_role_id ~ '^[0-9]{17,20}$'),
	rank public.member_rank not null,
	-- The role's name in Discord, only so whoever reads this table knows which role a row is.
	discord_role_name text
);

alter table public.discord_rank_roles enable row level security;

-- No policies and no grant for anon or authenticated: nobody reads or changes this table from the
-- browser. Only discord-sync reads it, with the secret key.
revoke all on table public.discord_rank_roles from public, anon, authenticated, service_role;
grant select on public.discord_rank_roles to service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. What discord-sync may read and write in members
-- ---------------------------------------------------------------------------------------------------

-- Read: find the signed-in member's row by their Auth user id, and the Discord ID to ask Discord about.
grant select (id, discord_id, auth_user_id) on public.members to service_role;

-- Write: only what comes from Discord. The member's own profile fields (display_name, favourite_anime,
-- card_photo, show_on_thank_you_wall) and the card token stay out of reach of the function too.
grant update (rank, rank_synced_at, in_server, discord_name, discord_handle, discord_avatar_url)
on public.members to service_role;
