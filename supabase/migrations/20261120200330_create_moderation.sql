-- Leden: what the moderators (trial yakuza and up) keep to keep the community safe. Warns, bans, notes and
-- koppelingen (context between two members) hang on a members row, and through it on the Discord ID, so they stay
-- when someone deletes their account (decision V31: delete_my_account empties the row but keeps it). Tickets come from
-- Discord: Ticket Tool closes a ticket and posts it in #ticket-logs, Amelia (the DAC bot) reads that and hands it to
-- the Edge Function amelia-webhook, which writes it here with the people in it, matched on their Discord ID.
-- Amelia also works the other way: she reads discord_actions, the queue of DMs and bans the dashboard asks for.
--
-- The rules (docs/context/04-besluiten.md): a yellow warn counts 1 year, a red one 2 years. Two yellows that count
-- become one red. A second red that counts opens the ban dialog, filled in (V28); the yakuza confirms. A warn or ban by
-- a yakuza or higher applies at once, without anyone else deciding. A ban has no end date; an unban comes from Amelia,
-- after the separate unban server. Every step lands in the audit log, which Leden › Logboek reads.
--
-- Security: the browser reads these tables with a plain select, and RLS lets only those with access to Leden read
-- them (tickets: only the moderation ranks, through private.can_read_tickets()). Warns and bans are written only
-- through the functions below, because giving one takes several steps that must happen together (merging two
-- yellows, a push, a DM in the queue). Notes and koppelingen are plain inserts guarded by RLS.


-- ---------------------------------------------------------------------------------------------------
-- 1. Types, and what Amelia's member file adds to members
-- ---------------------------------------------------------------------------------------------------

-- The colour of a warn: yellow counts 1 year, red 2 years.
create type public.warn_colour as enum ('yellow', 'red');

-- What a koppeling between two members says: they had a fight (Ruzie), one made the other leave (Joeg iemand weg),
-- the two accounts are the same person (Zelfde persoon), or something else (Anders).
create type public.link_kind as enum ('fight', 'drove_away', 'same_person', 'other');

-- What Amelia is asked to do in Discord: send a DM, or ban someone from the server.
create type public.discord_action_kind as enum ('dm', 'ban');

-- A warn is a notification of its own kind. No row in notification_preferences means push on, and Jij › Meldingen
-- has no switch for it: a warn is something the member must hear about.
alter type public.notification_kind add value 'moderation';

-- When someone joined the Discord server ("Lid sinds") and when Amelia last saw them there ("Laatst gezien"). Both
-- come from Amelia's member file; null for someone she has not reported yet.
alter table public.members
	add column joined_at timestamptz,
	add column last_seen_at timestamptz;


-- ---------------------------------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------------------------------

-- One closed Discord ticket, as Ticket Tool logged it in #ticket-logs. Only amelia-webhook writes it (with the secret
-- key); nobody makes or changes a ticket from the browser.
create table public.tickets (
	id bigint generated always as identity primary key,
	-- Ticket Tool's name for it, such as 'ticket-0418'. Amelia sends a ticket again when it changes, so this is the key.
	number text not null unique check (char_length(number) between 1 and 100),
	-- What it was about, such as 'Spoilers in #algemeen'.
	subject text not null check (char_length(subject) between 1 and 200),
	opened_by_discord_id text check (opened_by_discord_id ~ '^[0-9]{17,20}$'),
	opened_by_name text,
	closed_by_discord_id text check (closed_by_discord_id ~ '^[0-9]{17,20}$'),
	closed_by_name text,
	opened_at timestamptz,
	closed_at timestamptz not null,
	-- The whole conversation, oldest first: [{ "discord_id", "name", "sent_at", "text" }].
	messages jsonb not null default '[]' check (jsonb_typeof(messages) = 'array'),
	-- How many messages that is, kept by the database, so a list of tickets does not have to load every conversation.
	message_count integer generated always as (jsonb_array_length(messages)) stored,
	-- The transcript file Ticket Tool posted (Downloaden), and its post in #ticket-logs (Openen in Discord).
	transcript_url text check (transcript_url ~ '^https://'),
	log_message_url text check (log_message_url ~ '^https://'),
	created_at timestamptz not null default now()
);

create index tickets_closed_at_idx on public.tickets (closed_at desc);

alter table public.tickets enable row level security;

-- Who was in a ticket, by Discord ID. Not a reference to members: someone in a ticket may never have been in the
-- dashboard, or may have left the server. The dossier finds a member's tickets through their Discord ID.
create table public.ticket_participants (
	ticket_id bigint not null references public.tickets (id) on delete cascade,
	discord_id text not null check (discord_id ~ '^[0-9]{17,20}$'),
	-- The Discord name at the time of the ticket.
	name text not null,
	avatar_url text,
	-- How many messages they wrote in it.
	message_count integer not null default 0 check (message_count >= 0),
	primary key (ticket_id, discord_id)
);

create index ticket_participants_discord_id_idx on public.ticket_participants (discord_id);

alter table public.ticket_participants enable row level security;

-- One warn. It counts until counts_until, unless it was revoked or merged into a red one. Written only by give_warn()
-- and revoke_warn().
create table public.warns (
	id bigint generated always as identity primary key,
	member_id bigint not null references public.members (id),
	colour public.warn_colour not null,
	reason text not null check (char_length(reason) between 1 and 200),
	-- What it is about: a ticket this member was in, or a pasted link to a message in Discord. Exactly one.
	ticket_id bigint references public.tickets (id),
	discord_link text check (discord_link ~ '^https://(ptb\.|canary\.)?discord(app)?\.com/channels/'),
	given_by bigint references public.members (id),
	created_at timestamptz not null default now(),
	counts_until timestamptz not null,
	-- A red one that two yellows became (the new yellow and one that still counted).
	is_combined boolean not null default false,
	-- For a yellow that became part of a red: that red. It no longer counts on its own.
	merged_into bigint references public.warns (id),
	revoked_at timestamptz,
	revoked_by bigint references public.members (id),
	revoke_reason text check (char_length(revoke_reason) between 1 and 200),
	check (num_nonnulls(ticket_id, discord_link) = 1),
	check ((revoked_at is null) = (revoke_reason is null))
);

create index warns_member_id_idx on public.warns (member_id);
create index warns_ticket_id_idx on public.warns (ticket_id);
create index warns_given_by_idx on public.warns (given_by);
create index warns_merged_into_idx on public.warns (merged_into);
create index warns_revoked_by_idx on public.warns (revoked_by);

alter table public.warns enable row level security;

-- One ban. It has no end date: it lasts until Amelia reports an unban (lifted_at). Written only by ban_member() and,
-- for the unban, amelia-webhook.
create table public.bans (
	id bigint generated always as identity primary key,
	member_id bigint not null references public.members (id),
	reason text not null check (char_length(reason) between 1 and 200),
	ticket_id bigint references public.tickets (id),
	-- Whether Amelia also bans them in Discord. Off for someone already banned there by hand.
	also_in_discord boolean not null default true,
	banned_by bigint references public.members (id),
	created_at timestamptz not null default now(),
	lifted_at timestamptz
);

-- One ban at a time per member: a second ban while one stands is refused.
create unique index bans_one_standing_per_member_idx on public.bans (member_id) where lifted_at is null;
create index bans_member_id_idx on public.bans (member_id);
create index bans_ticket_id_idx on public.bans (ticket_id);
create index bans_banned_by_idx on public.bans (banned_by);

alter table public.bans enable row level security;

-- A note about a member, by a moderator ("Meldde een discussie netjes via een ticket").
create table public.member_notes (
	id bigint generated always as identity primary key,
	member_id bigint not null references public.members (id),
	body text not null check (char_length(body) between 1 and 2000),
	-- Always the one who writes it, through the default; the browser cannot send another.
	written_by bigint default private.current_member_id() references public.members (id),
	created_at timestamptz not null default now()
);

create index member_notes_member_id_idx on public.member_notes (member_id);
create index member_notes_written_by_idx on public.member_notes (written_by);

alter table public.member_notes enable row level security;

-- A koppeling: context between two members, with a note and maybe a ticket. One row, shown at both members.
create table public.member_links (
	id bigint generated always as identity primary key,
	-- The member whose dossier it was added from, and the other one.
	member_id bigint not null references public.members (id),
	other_member_id bigint not null references public.members (id),
	kind public.link_kind not null,
	note text not null check (char_length(note) between 1 and 1000),
	ticket_id bigint references public.tickets (id),
	added_by bigint default private.current_member_id() references public.members (id),
	created_at timestamptz not null default now(),
	check (member_id <> other_member_id)
);

create index member_links_member_id_idx on public.member_links (member_id);
create index member_links_other_member_id_idx on public.member_links (other_member_id);
create index member_links_ticket_id_idx on public.member_links (ticket_id);
create index member_links_added_by_idx on public.member_links (added_by);

alter table public.member_links enable row level security;

-- The queue Amelia works through: DMs and bans the dashboard asks for. She reads the open rows with the secret key,
-- does them in Discord and fills in done_at (or failed_reason). Nobody reads it from the browser.
create table public.discord_actions (
	id bigint generated always as identity primary key,
	kind public.discord_action_kind not null,
	discord_id text not null check (discord_id ~ '^[0-9]{17,20}$'),
	-- The reason Amelia puts in the DM (and in the Discord ban).
	reason text not null,
	-- For a warn's DM: its colour and until when it counts, so Amelia can say it.
	warn_id bigint references public.warns (id),
	ban_id bigint references public.bans (id),
	created_at timestamptz not null default now(),
	done_at timestamptz,
	failed_reason text
);

create index discord_actions_open_idx on public.discord_actions (created_at) where done_at is null;
create index discord_actions_warn_id_idx on public.discord_actions (warn_id);
create index discord_actions_ban_id_idx on public.discord_actions (ban_id);

alter table public.discord_actions enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 3. Every moderation step in the audit log
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that writes a log row for every warn, ban, note and koppeling, whoever writes it (a function, the
-- browser, amelia-webhook). SECURITY DEFINER because nobody may insert into audit_log directly. The ticket number is
-- copied into the details, so the log still reads well without a join.
create function private.log_moderation_step()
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
				jsonb_build_object(
					'colour', new.colour,
					'reason', new.reason,
					'is_combined', new.is_combined,
					'ticket', (select ticket.number from public.tickets as ticket where ticket.id = new.ticket_id)
				)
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
				jsonb_build_object(
					'reason', new.reason,
					'also_in_discord', new.also_in_discord,
					'ticket', (select ticket.number from public.tickets as ticket where ticket.id = new.ticket_id)
				)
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

create trigger log_moderation_step
after insert or update on public.warns
for each row execute function private.log_moderation_step();

create trigger log_moderation_step
after insert or update on public.bans
for each row execute function private.log_moderation_step();

create trigger log_moderation_step
after insert on public.member_notes
for each row execute function private.log_moderation_step();

create trigger log_moderation_step
after insert or delete on public.member_links
for each row execute function private.log_moderation_step();


-- ---------------------------------------------------------------------------------------------------
-- 4. Banned, for the scanner
-- ---------------------------------------------------------------------------------------------------

-- Whether a member is banned now: a ban that Amelia has not reported lifted. Replaces the placeholder from
-- create_conventions, so scan_member_card() flags a banned card (the scan still counts: decision on con days).
create or replace function private.is_banned(target_member bigint)
returns boolean
language sql
stable
set search_path = ''
as $$
	select exists (select 1 from public.bans where member_id = target_member and lifted_at is null);
$$;

-- Since when a member is banned (Dutch date), or null when they are not.
create or replace function private.banned_since(target_member bigint)
returns date
language sql
stable
set search_path = ''
as $$
	select (created_at at time zone 'Europe/Amsterdam')::date
	from public.bans
	where member_id = target_member and lifted_at is null;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. Giving and revoking a warn, and a ban
-- ---------------------------------------------------------------------------------------------------

-- How many warns of one colour count for a member right now: not revoked, not merged into a red, not yet over.
create function private.counting_warns(target_member bigint, target_colour public.warn_colour)
returns integer
language sql
stable
set search_path = ''
as $$
	select count(*)::integer
	from public.warns
	where member_id = target_member
		and colour = target_colour
		and revoked_at is null
		and merged_into is null
		and counts_until > now();
$$;

-- RPC: gives a member a warn, from their dossier. A yellow counts 1 year, a red 2 years. A yellow while another yellow
-- still counts makes the two one red (counting 2 years from now): the new warn is stored as that red, and the older
-- yellow points at it. The member gets a push and Amelia gets a DM to send. The answer says whether two yellows became
-- a red, and whether a second red now counts: then the dashboard opens the ban dialog, filled in (V28).
--
-- SECURITY DEFINER because the browser may not write warns, notifications or the Discord queue itself. The checks it
-- does in their place: edit access to Leden (trial yakuza and up), not yourself, exactly one of a ticket or a Discord
-- link, and a ticket that this member was in. A parameter with the name of a column (reason) is written as
-- give_warn.reason, so Postgres never mixes the two up; the other functions do the same.
create function public.give_warn(
	target_member bigint,
	warn_colour public.warn_colour,
	reason text,
	target_ticket bigint default null,
	discord_link text default null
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

	if target_ticket is not null and not exists (
		select 1 from public.ticket_participants
		where ticket_id = target_ticket and discord_id = member.discord_id
	) then
		raise exception 'give_warn: the member was not in this ticket' using errcode = 'check_violation';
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

	-- The table's checks refuse an empty reason, both or neither of ticket and link, and a link outside Discord.
	insert into public.warns (member_id, colour, reason, ticket_id, discord_link, given_by, counts_until, is_combined)
	values (
		member.id,
		case when older_yellow is null then warn_colour else 'red' end,
		trim(give_warn.reason),
		target_ticket,
		nullif(trim(give_warn.discord_link), ''),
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

-- RPC: revokes a warn that was wrong, always with a reason, never your own. A red that two yellows became gives the
-- older yellow back: that one counts on its own again until its own end. SECURITY DEFINER for the same reason as
-- give_warn.
create function public.revoke_warn(target_warn bigint, reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	warn public.warns;
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'revoke_warn: only Leden with edit access revokes warns' using errcode = 'insufficient_privilege';
	end if;

	select * into warn from public.warns where id = target_warn for update;

	if warn.id is null then
		raise exception 'revoke_warn: no such warn' using errcode = 'no_data_found';
	end if;

	-- Nobody takes back their own warn, just as nobody gives themselves one or bans themselves.
	if warn.member_id = private.current_member_id() then
		raise exception 'revoke_warn: you cannot revoke your own warn' using errcode = 'insufficient_privilege';
	end if;

	if warn.revoked_at is not null then
		raise exception 'revoke_warn: the warn is already revoked' using errcode = 'check_violation';
	end if;

	update public.warns
	set revoked_at = now(), revoked_by = private.current_member_id(), revoke_reason = nullif(trim(revoke_warn.reason), '')
	where id = warn.id;

	update public.warns set merged_into = null where merged_into = warn.id;
end;
$$;

-- RPC: bans a member, from their dossier. No end date. With also_in_discord Amelia bans them in Discord too and sends
-- a DM with the reason. SECURITY DEFINER because the browser may not write bans or the Discord queue itself.
create function public.ban_member(
	target_member bigint,
	reason text,
	target_ticket bigint default null,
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

	insert into public.bans (member_id, reason, ticket_id, also_in_discord, banned_by)
	values (member.id, trim(ban_member.reason), target_ticket, ban_member.also_in_discord, private.current_member_id())
	returning * into new_ban;

	if ban_member.also_in_discord then
		insert into public.discord_actions (kind, discord_id, reason, ban_id)
		values ('ban', member.discord_id, new_ban.reason, new_ban.id);
	end if;

	return new_ban.id;
end;
$$;

-- RPC for Jij and Start: the signed-in member's own warns, newest first, without who gave them (the member sees what
-- happened, not which yakuza gave it). A revoked warn was a mistake, so it is left out. SECURITY DEFINER because a
-- member may not read the warns table, which holds everyone's.
create function public.my_warns()
returns table (
	id bigint,
	colour public.warn_colour,
	reason text,
	created_at timestamptz,
	counts_until timestamptz,
	is_combined boolean,
	merged_into bigint
)
language sql
stable
security definer
set search_path = ''
as $$
	select warn.id, warn.colour, warn.reason, warn.created_at, warn.counts_until, warn.is_combined, warn.merged_into
	from public.warns as warn
	where warn.member_id = private.current_member_id() and warn.revoked_at is null
	order by warn.created_at desc;
$$;

-- RPC for Jij: the signed-in member's standing ban, if any: since when and why.
create function public.my_ban()
returns table (created_at timestamptz, reason text)
language sql
stable
security definer
set search_path = ''
as $$
	select ban.created_at, ban.reason
	from public.bans as ban
	where ban.member_id = private.current_member_id() and ban.lifted_at is null;
$$;


-- RPC for amelia-webhook only: Amelia's member file, the people in the Discord server. Adds whoever is new and updates
-- the Discord fields of whoever is known, matched on the Discord ID; rank and the member's own profile fields stay as
-- they are. A function, so service_role needs no insert or update grant on the Discord ID itself (an upsert through
-- the Data API would need one). A time that is left out keeps the one that was there.
create function public.save_member_file(entries jsonb)
returns integer
language sql
security definer
set search_path = ''
as $$
	with saved as (
		insert into public.members (discord_id, discord_name, discord_handle, discord_avatar_url, in_server, joined_at, last_seen_at)
		select
			entry ->> 'discord_id',
			entry ->> 'name',
			entry ->> 'handle',
			entry ->> 'avatar_url',
			coalesce((entry ->> 'in_server')::boolean, true),
			(entry ->> 'joined_at')::timestamptz,
			(entry ->> 'last_seen_at')::timestamptz
		from jsonb_array_elements(entries) as entry
		on conflict (discord_id) do update set
			discord_name = excluded.discord_name,
			discord_handle = excluded.discord_handle,
			discord_avatar_url = excluded.discord_avatar_url,
			in_server = excluded.in_server,
			joined_at = coalesce(excluded.joined_at, members.joined_at),
			last_seen_at = coalesce(excluded.last_seen_at, members.last_seen_at)
		returning 1
	)
	select count(*)::integer from saved;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table
	public.tickets,
	public.ticket_participants,
	public.warns,
	public.bans,
	public.member_notes,
	public.member_links,
	public.discord_actions
from public, anon, authenticated, service_role;

revoke all on function
	private.log_moderation_step(),
	private.counting_warns(bigint, public.warn_colour),
	public.give_warn(bigint, public.warn_colour, text, bigint, text),
	public.revoke_warn(bigint, text),
	public.ban_member(bigint, text, bigint, boolean),
	public.my_warns(),
	public.my_ban(),
	public.save_member_file(jsonb)
from public, anon, authenticated, service_role;

grant execute on function public.save_member_file(jsonb) to service_role;

grant execute on function
	public.give_warn(bigint, public.warn_colour, text, bigint, text),
	public.revoke_warn(bigint, text),
	public.ban_member(bigint, text, bigint, boolean),
	public.my_warns(),
	public.my_ban()
to authenticated;

-- The new members columns: readable like the rest of the row (for Leden; a member reads their own).
grant select (joined_at, last_seen_at) on public.members to authenticated;

-- tickets and who was in them: only the moderation ranks, never through an internal role. No insert, update or delete
-- for the browser: tickets come from Discord.
create policy "The moderation ranks read tickets"
on public.tickets for select
to authenticated
using ((select private.can_read_tickets()));

create policy "The moderation ranks read who was in a ticket"
on public.ticket_participants for select
to authenticated
using ((select private.can_read_tickets()));

grant select on public.tickets, public.ticket_participants to authenticated;

-- warns and bans: read by Leden (read or edit); written only through the functions above. A member reads their own
-- through my_warns() and my_ban().
create policy "Leden reads warns"
on public.warns for select
to authenticated
using ((select private.access_level('members')) <> 'none');

create policy "Leden reads bans"
on public.bans for select
to authenticated
using ((select private.access_level('members')) <> 'none');

grant select on public.warns, public.bans to authenticated;

-- member_notes: Leden reads them; with edit access you add one, always under your own name.
create policy "Leden reads notes"
on public.member_notes for select
to authenticated
using ((select private.access_level('members')) <> 'none');

create policy "Leden adds notes under their own name"
on public.member_notes for insert
to authenticated
with check (
	(select private.access_level('members')) = 'edit'
	and written_by = (select private.current_member_id())
);

grant select on public.member_notes to authenticated;
grant insert (member_id, body) on public.member_notes to authenticated;

-- member_links: Leden reads them; with edit access you add one under your own name, and remove one.
create policy "Leden reads koppelingen"
on public.member_links for select
to authenticated
using ((select private.access_level('members')) <> 'none');

create policy "Leden adds koppelingen under their own name"
on public.member_links for insert
to authenticated
with check (
	(select private.access_level('members')) = 'edit'
	and added_by = (select private.current_member_id())
);

create policy "Leden removes koppelingen"
on public.member_links for delete
to authenticated
using ((select private.access_level('members')) = 'edit');

grant select, delete on public.member_links to authenticated;
grant insert (member_id, other_member_id, kind, note, ticket_id) on public.member_links to authenticated;

-- audit_log: Leden reads the moderation steps (Leden › Logboek), on top of Beheer, which reads everything.
create policy "Leden reads the moderation steps"
on public.audit_log for select
to authenticated
using (
	(select private.access_level('members')) <> 'none'
	and action in ('warn_given', 'warn_revoked', 'ban_given', 'ban_lifted', 'note_added', 'link_added', 'link_removed')
);

-- discord_actions: no policy and no grant for the browser at all.

-- What amelia-webhook (the secret key, role service_role) reads and writes: tickets and who was in them, the unban of a
-- ban, the rank after a role change (its grant is in migration discord_sync), and Amelia's member file through
-- save_member_file() above. And what Amelia herself does with the
-- secret key: read the queue and mark an action done.
grant select, insert, update on public.tickets, public.ticket_participants to service_role;
grant select (id, member_id, lifted_at) on public.bans to service_role;
grant update (lifted_at) on public.bans to service_role;
grant select on public.discord_actions to service_role;
grant select (id, colour, counts_until) on public.warns to service_role;
grant update (done_at, failed_reason) on public.discord_actions to service_role;
