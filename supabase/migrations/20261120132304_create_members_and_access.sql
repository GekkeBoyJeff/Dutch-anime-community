-- The foundation of the dashboard: who someone is (members), what they may open (module_access), what
-- changed (audit_log) and how they are told about it (notifications and push subscriptions).
--
-- How security works here: the site talks to Supabase straight from the browser with the publishable key,
-- so Row Level Security (RLS) on every table is the only thing that protects data. A policy says which
-- rows a signed-in person may read or change; a GRANT says which tables and columns a role may touch at
-- all. Both must allow an action before it happens. Every grant below is explicit, and nothing is
-- granted to anon (someone who is not signed in).
--
-- The helper functions live in the schema `private`, which the Data API does not expose, so nobody can
-- call them over HTTP; policies call them from inside the database.


-- ---------------------------------------------------------------------------------------------------
-- 1. Schema and types
-- ---------------------------------------------------------------------------------------------------

-- Helpers that policies and triggers use. Signed-in users need USAGE so their policies can call them;
-- the schema stays unreachable over the API because it is not one of the exposed schemas.
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- The rank someone has in Discord. Two ladders share one list: moderation (member, trial yakuza, yakuza,
-- head yakuza, oyabun) and events (member, stand-staff, event manager). Everyone has exactly one.
create type public.member_rank as enum (
	'member',
	'stand_staff',
	'event_manager',
	'trial_yakuza',
	'yakuza',
	'head_yakuza',
	'oyabun'
);

-- Roles given in the dashboard on top of a rank: editor (Redacteur), treasurer (Penningmeester) and
-- web developer. A member can have none, one or several.
create type public.internal_role as enum ('editor', 'treasurer', 'web_developer');

-- The eight modules of the dashboard menu: Start, Evenementen, Leden, Geld, Inhoud, Berichten, Beheer, Jij.
create type public.dashboard_module as enum (
	'start',
	'events',
	'members',
	'money',
	'content',
	'messages',
	'manage',
	'me'
);

-- What someone may do in a module: edit (Bewerken), read (Lezen) or none. The order matters:
-- 'none' < 'read' < 'edit', so max() picks the highest when a rank and internal roles each give some.
create type public.access as enum ('none', 'read', 'edit');

-- Which photo the member card shows: the Discord avatar, or Amelia (the DAC mascot) to keep your own
-- photo hidden.
create type public.card_photo as enum ('discord', 'amelia');

-- The kinds of notification a member can switch on or off under Jij › Meldingen.
create type public.notification_kind as enum ('events', 'reminders', 'waitlist', 'surveys');


-- ---------------------------------------------------------------------------------------------------
-- 2. Members, and who is signed in
-- ---------------------------------------------------------------------------------------------------

-- One row per person from the DAC Discord server that the dashboard knows. The Discord ID is the real
-- identity: warns, notes and bans hang on it, so they stay when someone deletes their account
-- (auth_user_id then becomes null). Name, handle, avatar and rank come from Discord; the member edits
-- only display_name, favourite_anime, card_photo and show_on_thank_you_wall (see the column grants).
create table public.members (
	id bigint generated always as identity primary key,
	-- A Discord ID (a "snowflake"): 17 to 20 digits. Text, because it does not fit a JavaScript number.
	discord_id text not null unique check (discord_id ~ '^[0-9]{17,20}$'),
	auth_user_id uuid unique references auth.users (id) on delete set null,
	discord_name text not null,
	discord_handle text not null,
	discord_avatar_url text,
	rank public.member_rank not null default 'member',
	-- When the rank was last read from Discord; null until the first sync.
	rank_synced_at timestamptz,
	-- Whether the person is still in the DAC Discord server, as of the last sync.
	in_server boolean not null default false,
	display_name text check (char_length(display_name) between 1 and 50),
	favourite_anime text check (char_length(favourite_anime) between 1 and 100),
	card_photo public.card_photo not null default 'discord',
	-- Off until the member turns it on: a name only appears on the public Thank you wall by choice.
	show_on_thank_you_wall boolean not null default false,
	-- The random code behind the QR on the member card, scanned at the DAC stand. Random so nobody can
	-- guess someone else's; a new one replaces it when a card leaks.
	card_token uuid not null unique default gen_random_uuid(),
	created_at timestamptz not null default now()
);

alter table public.members enable row level security;

-- The members row of whoever is signed in, or null. auth.uid() reads the user id from the request's JWT.
-- SECURITY DEFINER so it can read members without going through the members policies, which call it
-- themselves (that would loop). search_path = '' so nobody can slip in a look-alike table.
create function private.current_member_id()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
	select id from public.members where auth_user_id = (select auth.uid());
$$;

-- The rank of whoever is signed in, or null.
create function private.current_rank()
returns public.member_rank
language sql
stable
security definer
set search_path = ''
as $$
	select rank from public.members where auth_user_id = (select auth.uid());
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. The other tables
-- ---------------------------------------------------------------------------------------------------

-- Internal roles per member. Only the oyabun may give or take away web_developer; anyone with edit
-- access to Beheer gives the other two (see the policies below).
create table public.member_internal_roles (
	member_id bigint not null references public.members (id) on delete cascade,
	internal_role public.internal_role not null,
	-- Who gave the role: the signed-in member, through the default. Null when set in the database.
	granted_by bigint default private.current_member_id() references public.members (id) on delete set null,
	granted_at timestamptz not null default now(),
	primary key (member_id, internal_role)
);

create index member_internal_roles_granted_by_idx on public.member_internal_roles (granted_by);

alter table public.member_internal_roles enable row level security;

-- The access table: for every rank and every internal role, the access per module. It is the one source
-- for RLS, the menu and the buttons. Each row is one cell: a rank or an internal role (never both) × a
-- module.
create table public.module_access (
	id bigint generated always as identity primary key,
	rank public.member_rank,
	internal_role public.internal_role,
	module public.dashboard_module not null,
	access public.access not null,
	check (num_nonnulls(rank, internal_role) = 1),
	-- One cell per rank or role and module. NULLS NOT DISTINCT so the empty side still counts as a value.
	unique nulls not distinct (rank, internal_role, module)
);

alter table public.module_access enable row level security;

-- Every change in access and roles, for Beheer › Logboek. Append-only: rows come only from triggers and
-- functions in this database, and a trigger refuses every update and delete. No foreign keys on
-- purpose: the log must outlive the members it mentions.
create table public.audit_log (
	id bigint generated always as identity primary key,
	created_at timestamptz not null default now(),
	-- The member who did it; null when it happened in the database itself (a migration, the seed).
	actor_member_id bigint,
	-- What happened, as a short key such as 'internal_role_granted'.
	action text not null,
	-- The member it happened to, if any.
	subject_member_id bigint,
	details jsonb not null default '{}'
);

alter table public.audit_log enable row level security;

-- Messages for one member, under the bell and Jij › Meldingen. Other modules write them (with the secret
-- key or from a trigger); the member may only mark one as read.
create table public.notifications (
	id bigint generated always as identity primary key,
	member_id bigint not null references public.members (id) on delete cascade,
	kind public.notification_kind not null,
	title text not null,
	body text,
	-- Where the notification leads in the dashboard, such as '/dashboard/events/'.
	href text,
	created_at timestamptz not null default now(),
	read_at timestamptz
);

create index notifications_member_id_created_at_idx on public.notifications (member_id, created_at desc);

alter table public.notifications enable row level security;

-- Which kinds of notification a member wants as a push. No row for a kind means the default: push on.
create table public.notification_preferences (
	member_id bigint not null default private.current_member_id() references public.members (id) on delete cascade,
	kind public.notification_kind not null,
	push boolean not null,
	primary key (member_id, kind)
);

alter table public.notification_preferences enable row level security;

-- The browsers and phones a member installed the dashboard on as an app, for Web Push. A push service
-- gives each install an endpoint URL and two keys; a push is sent to the endpoint, encrypted with them.
create table public.push_subscriptions (
	id bigint generated always as identity primary key,
	member_id bigint not null default private.current_member_id() references public.members (id) on delete cascade,
	endpoint text not null unique,
	p256dh_key text not null,
	auth_secret text not null,
	created_at timestamptz not null default now()
);

create index push_subscriptions_member_id_idx on public.push_subscriptions (member_id);

alter table public.push_subscriptions enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 4. Access per module
-- ---------------------------------------------------------------------------------------------------

-- The fixed cells of the access table, or null for a cell that Beheer may change. Start and Jij are
-- edit for every rank (everyone has their own start page and their own details; an internal role adds
-- nothing there, so its cell is none). Berichten is for the oyabun alone, because it holds the site's
-- forms and the contact mailbox.
create function private.fixed_access(
	cell_rank public.member_rank,
	cell_internal_role public.internal_role,
	cell_module public.dashboard_module
)
returns public.access
language sql
immutable
set search_path = ''
as $$
	select case
		when cell_module in ('start', 'me') and cell_rank is not null then 'edit'
		when cell_module in ('start', 'me') then 'none'
		when cell_module = 'messages' and cell_rank = 'oyabun' then 'edit'
		when cell_module = 'messages' then 'none'
	end::public.access;
$$;

-- Trigger function that keeps the fixed cells fixed, whoever writes (Beheer, a migration, the secret
-- key). A cell keeps its place: an update may change its access, never its rank, role or module.
create function private.protect_fixed_access_cells()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
	fixed public.access;
begin
	if tg_op = 'DELETE' then
		if private.fixed_access(old.rank, old.internal_role, old.module) is not null then
			raise exception 'module_access: the % cell is fixed and cannot be removed', old.module
				using errcode = 'check_violation';
		end if;
		return old;
	end if;

	if tg_op = 'UPDATE' and (
		new.rank is distinct from old.rank
		or new.internal_role is distinct from old.internal_role
		or new.module <> old.module
	) then
		raise exception 'module_access: a cell cannot move; change its access instead'
			using errcode = 'check_violation';
	end if;

	fixed := private.fixed_access(new.rank, new.internal_role, new.module);
	if fixed is not null and new.access <> fixed then
		raise exception 'module_access: the % cell is fixed at %', new.module, fixed
			using errcode = 'check_violation';
	end if;
	return new;
end;
$$;

create trigger protect_fixed_access_cells
before insert or update or delete on public.module_access
for each row execute function private.protect_fixed_access_cells();

-- The access matrix, one line per rank or internal role, in the order of the menu. A trial yakuza has
-- the same access as a yakuza: it is the same rank with another title. An internal role only lists
-- what it adds on top of a rank; a member's access is the highest of their rank and their roles.
insert into public.module_access (rank, module, access)
select matrix.rank::public.member_rank, cell.module::public.dashboard_module, cell.access::public.access
from (
	values
		-- rank            start   events  members money   content messages manage  me
		('member',        'edit', 'read', 'none', 'none', 'none', 'none', 'none', 'edit'),
		('stand_staff',   'edit', 'read', 'none', 'none', 'none', 'none', 'none', 'edit'),
		('event_manager', 'edit', 'edit', 'none', 'none', 'none', 'none', 'none', 'edit'),
		('trial_yakuza',  'edit', 'edit', 'edit', 'none', 'read', 'none', 'none', 'edit'),
		('yakuza',        'edit', 'edit', 'edit', 'none', 'read', 'none', 'none', 'edit'),
		('head_yakuza',   'edit', 'edit', 'edit', 'edit', 'edit', 'none', 'edit', 'edit'),
		('oyabun',        'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit')
) as matrix (rank, start, events, members, money, content, messages, manage, me)
cross join lateral (
	values
		('start', matrix.start),
		('events', matrix.events),
		('members', matrix.members),
		('money', matrix.money),
		('content', matrix.content),
		('messages', matrix.messages),
		('manage', matrix.manage),
		('me', matrix.me)
) as cell (module, access);

insert into public.module_access (internal_role, module, access)
select matrix.internal_role::public.internal_role, cell.module::public.dashboard_module, cell.access::public.access
from (
	values
		-- internal role   start   events  members money   content messages manage  me
		('editor',        'none', 'edit', 'none', 'none', 'edit', 'none', 'none', 'none'),
		('treasurer',     'none', 'none', 'none', 'edit', 'none', 'none', 'none', 'none'),
		('web_developer', 'none', 'none', 'none', 'none', 'edit', 'none', 'none', 'none')
) as matrix (internal_role, start, events, members, money, content, messages, manage, me)
cross join lateral (
	values
		('start', matrix.start),
		('events', matrix.events),
		('members', matrix.members),
		('money', matrix.money),
		('content', matrix.content),
		('messages', matrix.messages),
		('manage', matrix.manage),
		('me', matrix.me)
) as cell (module, access);

-- The access the signed-in member has to one module: the highest of the cell for their rank and the
-- cells for each of their internal roles. 'none' when nobody is signed in or the user has no members
-- row. Every RLS policy of a module asks this, so a change in module_access works at once.
create function private.access_level(target_module public.dashboard_module)
returns public.access
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(max(cell.access), 'none')
	from public.module_access as cell
	join public.members as member on member.id = private.current_member_id()
	where cell.module = target_module
		and (
			cell.rank = member.rank
			or cell.internal_role in (
				select held.internal_role
				from public.member_internal_roles as held
				where held.member_id = member.id
			)
		);
$$;

-- Whether the signed-in member may read tickets (under Leden): trial yakuza and up. Tickets are
-- conversations with the moderators, so an editor or treasurer never sees them through a role.
create function private.can_read_tickets()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(private.current_rank() in ('trial_yakuza', 'yakuza', 'head_yakuza', 'oyabun'), false);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. The audit log
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that refuses every update, delete and truncate of the audit log, also for the
-- database owner: a log that can be edited proves nothing.
create function private.refuse_audit_log_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	raise exception 'audit_log is append-only: rows cannot be changed or removed'
		using errcode = 'insufficient_privilege';
end;
$$;

create trigger refuse_audit_log_change
before update or delete on public.audit_log
for each row execute function private.refuse_audit_log_change();

create trigger refuse_audit_log_truncate
before truncate on public.audit_log
for each statement execute function private.refuse_audit_log_change();

-- Trigger function that writes a log row when an internal role is given or taken away. SECURITY DEFINER
-- because nobody may insert into audit_log directly; this trigger is the only way in.
create function private.log_internal_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if tg_op = 'INSERT' then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (new.granted_by, 'internal_role_granted', new.member_id, jsonb_build_object('internal_role', new.internal_role));
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (private.current_member_id(), 'internal_role_revoked', old.member_id, jsonb_build_object('internal_role', old.internal_role));
	return old;
end;
$$;

create trigger log_internal_role_change
after insert or delete on public.member_internal_roles
for each row execute function private.log_internal_role_change();


-- ---------------------------------------------------------------------------------------------------
-- 6. Signing in with Discord
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that runs when Supabase Auth creates a user. For a Discord sign-in it links the user
-- to the members row with that Discord ID, or creates one (rank member; the real rank comes from the
-- Discord sync). The Discord ID is read from raw_user_meta_data, which a user can edit later, so it is
-- trusted only here, at creation, and only when raw_app_meta_data (which only the Auth server writes)
-- says the provider is Discord. An e-mail sign-up with a made-up provider_id is ignored.
create function private.link_member_to_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	discord_id text := new.raw_user_meta_data ->> 'provider_id';
begin
	if new.raw_app_meta_data ->> 'provider' is distinct from 'discord' or discord_id is null then
		return new;
	end if;

	-- Discord's display name is global_name; full_name holds the username (the handle).
	insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url)
	values (
		discord_id,
		new.id,
		coalesce(new.raw_user_meta_data -> 'custom_claims' ->> 'global_name', new.raw_user_meta_data ->> 'full_name'),
		new.raw_user_meta_data ->> 'full_name',
		new.raw_user_meta_data ->> 'avatar_url'
	)
	on conflict on constraint members_discord_id_key do update set
		auth_user_id = excluded.auth_user_id,
		discord_name = excluded.discord_name,
		discord_handle = excluded.discord_handle,
		discord_avatar_url = excluded.discord_avatar_url;
	return new;
end;
$$;

create trigger link_member_to_auth_user
after insert on auth.users
for each row execute function private.link_member_to_auth_user();


-- ---------------------------------------------------------------------------------------------------
-- 7. Policies and grants
-- ---------------------------------------------------------------------------------------------------

-- Start from nothing: no role keeps a default privilege on these tables or functions, so everything a
-- role can do is granted on purpose below. The secret key (service_role) gets its grants together with
-- the Edge Functions that use it.
revoke all on table
	public.members,
	public.member_internal_roles,
	public.module_access,
	public.audit_log,
	public.notifications,
	public.notification_preferences,
	public.push_subscriptions
from public, anon, authenticated, service_role;

revoke all on function
	private.current_member_id(),
	private.current_rank(),
	private.fixed_access(public.member_rank, public.internal_role, public.dashboard_module),
	private.protect_fixed_access_cells(),
	private.access_level(public.dashboard_module),
	private.can_read_tickets(),
	private.refuse_audit_log_change(),
	private.log_internal_role_change(),
	private.link_member_to_auth_user()
from public, anon, authenticated, service_role;

-- Policies run as the signed-in user, so the helpers they call must be executable by authenticated.
grant execute on function
	private.current_member_id(),
	private.current_rank(),
	private.access_level(public.dashboard_module),
	private.can_read_tickets()
to authenticated;

-- members: you read your own row; with access to Leden (read or edit) you read everyone.
create policy "Members read themselves; Leden reads everyone"
on public.members for select
to authenticated
using (
	auth_user_id = (select auth.uid())
	or (select private.access_level('members')) <> 'none'
);

-- members: you change your own row, and the column grant below limits that to your profile fields.
-- Rank, Discord ID and the Discord fields are not granted, so nobody changes them from the browser.
create policy "Members update their own profile"
on public.members for update
to authenticated
using (auth_user_id = (select auth.uid()))
with check (auth_user_id = (select auth.uid()));

-- Every column except card_token. The card token is the secret behind the QR code on a member's card: whoever
-- knows it can present that card at the stand. So nobody reads it through the table, not even Leden; a member
-- gets their own token only through my_card_token() below.
grant select (
	id, discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url, rank, rank_synced_at,
	in_server, display_name, favourite_anime, card_photo, show_on_thank_you_wall, created_at
) on public.members to authenticated;
grant update (display_name, favourite_anime, card_photo, show_on_thank_you_wall) on public.members to authenticated;

-- member_internal_roles: you see your own roles; Beheer (read or edit) sees everyone's.
create policy "Members read their own roles; Beheer reads all"
on public.member_internal_roles for select
to authenticated
using (
	member_id = (select private.current_member_id())
	or (select private.access_level('manage')) <> 'none'
);

-- member_internal_roles: giving a role takes edit access to Beheer, is recorded under your own name,
-- and web_developer only comes from the oyabun (a web developer can add and remove site pages).
create policy "Beheer gives roles; only the oyabun gives web_developer"
on public.member_internal_roles for insert
to authenticated
with check (
	(select private.access_level('manage')) = 'edit'
	and granted_by = (select private.current_member_id())
	and (internal_role <> 'web_developer' or (select private.current_rank()) = 'oyabun')
);

-- member_internal_roles: taking a role away follows the same rule as giving it.
create policy "Beheer takes roles away; only the oyabun takes web_developer"
on public.member_internal_roles for delete
to authenticated
using (
	(select private.access_level('manage')) = 'edit'
	and (internal_role <> 'web_developer' or (select private.current_rank()) = 'oyabun')
);

-- Only member_id and internal_role are sent; granted_by and granted_at come from their defaults.
grant select, delete on public.member_internal_roles to authenticated;
grant insert (member_id, internal_role) on public.member_internal_roles to authenticated;

-- module_access: the whole table is for Beheer › Rollen. Everyone else gets their own access through
-- my_access(). Changing a cell comes with the Beheer screens.
create policy "Beheer reads the access table"
on public.module_access for select
to authenticated
using ((select private.access_level('manage')) <> 'none');

grant select on public.module_access to authenticated;

-- audit_log: Beheer reads the log. Nobody inserts, updates or deletes it from outside (no grant).
create policy "Beheer reads the audit log"
on public.audit_log for select
to authenticated
using ((select private.access_level('manage')) <> 'none');

grant select on public.audit_log to authenticated;

-- notifications: you read your own.
create policy "Members read their own notifications"
on public.notifications for select
to authenticated
using (member_id = (select private.current_member_id()));

-- notifications: you mark your own as read; the column grant allows read_at and nothing else.
create policy "Members mark their own notifications as read"
on public.notifications for update
to authenticated
using (member_id = (select private.current_member_id()))
with check (member_id = (select private.current_member_id()));

grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- notification_preferences: you read, add and change only your own.
create policy "Members read their own notification preferences"
on public.notification_preferences for select
to authenticated
using (member_id = (select private.current_member_id()));

create policy "Members add their own notification preferences"
on public.notification_preferences for insert
to authenticated
with check (member_id = (select private.current_member_id()));

create policy "Members change their own notification preferences"
on public.notification_preferences for update
to authenticated
using (member_id = (select private.current_member_id()))
with check (member_id = (select private.current_member_id()));

grant select on public.notification_preferences to authenticated;
grant insert (kind, push), update (push) on public.notification_preferences to authenticated;

-- push_subscriptions: you read, add and remove only your own installs.
create policy "Members read their own push subscriptions"
on public.push_subscriptions for select
to authenticated
using (member_id = (select private.current_member_id()));

create policy "Members add their own push subscriptions"
on public.push_subscriptions for insert
to authenticated
with check (member_id = (select private.current_member_id()));

create policy "Members remove their own push subscriptions"
on public.push_subscriptions for delete
to authenticated
using (member_id = (select private.current_member_id()));

grant select, delete on public.push_subscriptions to authenticated;
grant insert (endpoint, p256dh_key, auth_secret) on public.push_subscriptions to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 8. What the dashboard asks
-- ---------------------------------------------------------------------------------------------------

-- RPC for the dashboard: the signed-in member's access to every module, one row per module. The menu
-- and the buttons use it to decide what to show; the policies above still decide what is allowed.
-- SECURITY INVOKER (the default): it needs no extra rights, because access_level does the lookup.
create function public.my_access()
returns table (module public.dashboard_module, access public.access)
language sql
stable
set search_path = ''
as $$
	select dashboard.module, private.access_level(dashboard.module)
	from unnest(enum_range(null::public.dashboard_module)) as dashboard (module)
	order by dashboard.module;
$$;

revoke all on function public.my_access() from public, anon, authenticated, service_role;
grant execute on function public.my_access() to authenticated;

-- The signed-in member's own card token, for the QR code on the back of their card. Security definer because
-- the column is not granted to anyone (see the members grants); it returns only the caller's own token.
create function public.my_card_token()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
	select member.card_token
	from public.members as member
	where member.auth_user_id = (select auth.uid());
$$;

revoke all on function public.my_card_token() from public, anon, authenticated, service_role;
grant execute on function public.my_card_token() to authenticated;
