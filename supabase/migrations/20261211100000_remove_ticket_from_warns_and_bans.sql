-- Warns and bans no longer point at a ticket, and a warn no longer carries a link to a message in Discord. A ticket only
-- reaches the database after Ticket Tool has closed it, so a warn or ban is never given from one, and the moderators
-- never link a message: a warn or ban is about its reason. give_warn() and ban_member() lose those parameters, the
-- moderation log stops copying a ticket number for a warn or a ban (a member link keeps its ticket), and the columns go.
-- Log rows written before keep their ticket: the log is never changed.

-- The parameters change, so the old functions go first: create or replace would add a second one beside each.
drop function public.give_warn(bigint, public.warn_colour, text, bigint, text);
drop function public.ban_member(bigint, text, bigint, boolean);

-- RPC: gives a member a warn, from their dossier. A yellow counts 1 year, a red 2 years. A yellow while another yellow
-- still counts makes the two one red (counting 2 years from now): the new warn is stored as that red, and the older
-- yellow points at it. The member gets a push and Amelia gets a DM to send. The answer says whether two yellows became
-- a red, and whether a second red now counts: then the dashboard opens the ban dialog, filled in.
--
-- SECURITY DEFINER because the browser may not write warns, notifications or the Discord queue itself. The checks it
-- does in their place: edit access to Leden (trial yakuza and up), and not yourself. A parameter with the name of a
-- column (reason) is written as give_warn.reason, so Postgres never mixes the two up; the other functions do the same.
create function public.give_warn(
	target_member bigint,
	warn_colour public.warn_colour,
	reason text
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

	-- The table's check refuses an empty reason.
	insert into public.warns (member_id, colour, reason, given_by, counts_until, is_combined)
	values (
		member.id,
		case when older_yellow is null then warn_colour else 'red' end,
		trim(give_warn.reason),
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

-- RPC: bans a member, from their dossier. No end date. With also_in_discord Amelia bans them in Discord too and sends
-- a DM with the reason. SECURITY DEFINER because the browser may not write bans or the Discord queue itself.
create function public.ban_member(
	target_member bigint,
	reason text,
	also_in_discord boolean default true
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	member public.members;
	new_ban public.bans;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'ban_member: only Leden with edit access bans' using errcode = 'insufficient_privilege';
	end if;

	select * into member from public.members where id = target_member for update;

	if member.id is null then
		raise exception 'ban_member: no such member' using errcode = 'no_data_found';
	end if;

	if member.id = private.current_member_id() then
		raise exception 'ban_member: you cannot ban yourself' using errcode = 'check_violation';
	end if;

	if private.is_banned(member.id) then
		raise exception 'ban_member: the member is already banned' using errcode = 'unique_violation';
	end if;

	insert into public.bans (member_id, reason, also_in_discord, banned_by)
	values (member.id, trim(ban_member.reason), ban_member.also_in_discord, private.current_member_id())
	returning * into new_ban;

	if ban_member.also_in_discord then
		insert into public.discord_actions (kind, discord_id, reason, ban_id)
		values ('ban', member.discord_id, new_ban.reason, new_ban.id);
	end if;

	return new_ban.id;
end;
$$;

revoke all on function
	public.give_warn(bigint, public.warn_colour, text),
	public.ban_member(bigint, text, boolean)
from public, anon, authenticated, service_role;

grant execute on function
	public.give_warn(bigint, public.warn_colour, text),
	public.ban_member(bigint, text, boolean)
to authenticated;

-- Trigger function that writes a log row for every warn, ban, note and member link, whoever writes it (a function, the
-- browser, amelia-webhook). SECURITY DEFINER because nobody may insert into audit_log directly. A member link's ticket
-- number is copied into the details, so the row still reads well without a join.
create or replace function private.log_moderation_step()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if tg_table_name = 'member_links' and tg_op = 'DELETE' then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (
			private.current_member_id(),
			'link_removed',
			old.member_id,
			jsonb_build_object('other_member_id', old.other_member_id, 'kind', old.kind)
		);
		return old;
	end if;

	if tg_table_name = 'warns' then
		if tg_op = 'INSERT' then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.given_by,
				'warn_given',
				new.member_id,
				jsonb_build_object('colour', new.colour, 'reason', new.reason, 'is_combined', new.is_combined)
			);
		elsif old.revoked_at is null and new.revoked_at is not null then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.revoked_by,
				'warn_revoked',
				new.member_id,
				jsonb_build_object('colour', new.colour, 'reason', new.revoke_reason)
			);
		end if;
		return new;
	end if;

	if tg_table_name = 'bans' then
		if tg_op = 'INSERT' then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.banned_by,
				'ban_given',
				new.member_id,
				jsonb_build_object('reason', new.reason, 'also_in_discord', new.also_in_discord)
			);
		elsif old.lifted_at is null and new.lifted_at is not null then
			-- An unban comes from Amelia, so nobody in the dashboard did it.
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (null, 'ban_lifted', new.member_id, '{}');
		end if;
		return new;
	end if;

	if tg_table_name = 'member_notes' then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (new.written_by, 'note_added', new.member_id, '{}');
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (
		new.added_by,
		'link_added',
		new.member_id,
		jsonb_build_object(
			'other_member_id', new.other_member_id,
			'kind', new.kind,
			'ticket', (select ticket.number from public.tickets as ticket where ticket.id = new.ticket_id)
		)
	);
	return new;
end;
$$;

-- Their indexes and the check that a warn has exactly one of a ticket and a link go with the columns.
alter table public.warns
	drop column ticket_id,
	drop column discord_link;

alter table public.bans drop column ticket_id;
