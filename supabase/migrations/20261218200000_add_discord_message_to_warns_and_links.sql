-- A warn and a member link may point at the message in Discord they are about: the field "Bericht in Discord" in
-- "Warn geven" and "Bericht in Discord (niet verplicht)" in "Koppeling toevoegen", where a moderator pastes the link
-- Discord gives a message. The dossier shows it as a link under the warn and under the link. Both stay optional: a warn
-- or a link without a message is as valid as before.
--
-- - public.warns.discord_message_url and public.member_links.discord_message_url: empty, or a link to a message in
--   Discord (https://discord.com/channels/…, also on ptb., canary. and discordapp.com).
-- - public.give_warn() takes it as a fourth parameter that may be left out. Its parameters change, so the old function
--   goes first: create or replace would add a second one beside it. The rest of what it does is unchanged.
-- - The browser adds a member link with a plain insert, so its insert grant gets the new column. RLS is unchanged.

alter table public.warns
	add column discord_message_url text
		check (discord_message_url ~ '^https://(ptb\.|canary\.)?discord(app)?\.com/channels/');

alter table public.member_links
	add column discord_message_url text
		check (discord_message_url ~ '^https://(ptb\.|canary\.)?discord(app)?\.com/channels/');

grant insert (discord_message_url) on public.member_links to authenticated;

drop function public.give_warn(bigint, public.warn_colour, text);

-- RPC: gives a member a warn, from their dossier, with the message in Discord it is about when the moderator pastes
-- one. A yellow counts 1 year, a red 2 years. A yellow while another yellow still counts makes the two one red
-- (counting 2 years from now): the new warn is stored as that red, and the older yellow points at it. The member gets
-- a push and Amelia gets a DM to send. The answer says whether two yellows became a red, and whether a second red now
-- counts: then the dashboard opens the ban dialog, filled in.
--
-- SECURITY DEFINER because the browser may not write warns, notifications or the Discord queue itself. The checks it
-- does in their place: edit access to Leden (trial yakuza and up), and not yourself. A parameter with the name of a
-- column is written as give_warn.<name>, so Postgres never mixes the two up.
create function public.give_warn(
	target_member bigint,
	warn_colour public.warn_colour,
	reason text,
	discord_message_url text default null
)
returns table (warn_id bigint, became_red boolean, suggests_ban boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
	member public.members;
	older_yellow bigint;
	new_warn public.warns;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'give_warn: only Leden with edit access gives warns' using errcode = 'insufficient_privilege';
	end if;

	-- Lock the member's row, so two warns given at the same moment cannot both miss the other's yellow.
	select * into member from public.members where id = target_member for update;

	if member.id is null then
		raise exception 'give_warn: no such member' using errcode = 'no_data_found';
	end if;

	if member.id = private.current_member_id() then
		raise exception 'give_warn: you cannot warn yourself' using errcode = 'check_violation';
	end if;

	if warn_colour = 'yellow' then
		select id into older_yellow
		from public.warns
		where member_id = member.id
			and colour = 'yellow'
			and revoked_at is null
			and merged_into is null
			and counts_until > now()
		order by created_at
		limit 1;
	end if;

	-- The table's checks refuse an empty reason and an address that is not a message in Discord.
	insert into public.warns (member_id, colour, reason, discord_message_url, given_by, counts_until, is_combined)
	values (
		member.id,
		case when older_yellow is null then warn_colour else 'red' end,
		trim(give_warn.reason),
		nullif(trim(give_warn.discord_message_url), ''),
		private.current_member_id(),
		now() + case when warn_colour = 'yellow' and older_yellow is null then interval '1 year' else interval '2 years' end,
		older_yellow is not null
	)
	returning * into new_warn;

	if older_yellow is not null then
		update public.warns set merged_into = new_warn.id where id = older_yellow;
	end if;

	-- A push for the member, when they have an account to receive it on.
	if member.auth_user_id is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (
			member.id,
			'moderation',
			'Je hebt een warn gekregen',
			rtrim(new_warn.reason, '.') || '. Tik om te zien wat het betekent.',
			'/dashboard/jij/'
		);
	end if;

	insert into public.discord_actions (kind, discord_id, reason, warn_id)
	values ('dm', member.discord_id, new_warn.reason, new_warn.id);

	return query
	select
		new_warn.id,
		older_yellow is not null,
		private.counting_warns(member.id, 'red') >= 2 and not private.is_banned(member.id);
end;
$$;

revoke all on function public.give_warn(bigint, public.warn_colour, text, text) from public, anon, authenticated, service_role;
grant execute on function public.give_warn(bigint, public.warn_colour, text, text) to authenticated;
