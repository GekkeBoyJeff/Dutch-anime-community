-- pgTAP tests for the dashboard foundation (migration create_members_and_access): RLS and grants, the
-- access per module for every rank and internal role, the fixed cells, who may give internal roles,
-- the append-only audit log, what a member may change about himself, the Discord sign-in trigger, and
-- the notification tables. Everything runs in one transaction that is rolled back at the end, so the
-- test people below never stay in the database.

begin;

select plan(83);

-- ---------------------------------------------------------------------------------------------------
-- Test people: one per rank, one per internal role (on top of the member rank) and the combinations
-- from the role overview. Created as the database owner, so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('a0000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 15) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '2000000000000000' || lpad(person.number::text, 2, '0'),
	('a0000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'member', 'member'),
		(2, 'stand_staff', 'stand_staff'),
		(3, 'event_manager', 'event_manager'),
		(4, 'trial_yakuza', 'trial_yakuza'),
		(5, 'yakuza', 'yakuza'),
		(6, 'head_yakuza', 'head_yakuza'),
		(7, 'oyabun', 'oyabun'),
		(8, 'member_editor', 'member'),
		(9, 'member_treasurer', 'member'),
		(10, 'member_web_developer', 'member'),
		(11, 'stand_staff_editor', 'stand_staff'),
		(12, 'yakuza_treasurer', 'yakuza'),
		(13, 'stand_staff_web_developer', 'stand_staff'),
		(14, 'oyabun_editor', 'oyabun')
) as person (number, handle, rank);
-- Number 15 is a signed-in user without a members row.

insert into public.member_internal_roles (member_id, internal_role)
select member.id, given.internal_role::public.internal_role
from (
	values
		('member_editor', 'editor'),
		('member_treasurer', 'treasurer'),
		('member_web_developer', 'web_developer'),
		('stand_staff_editor', 'editor'),
		('yakuza_treasurer', 'treasurer'),
		('stand_staff_web_developer', 'web_developer'),
		('oyabun_editor', 'editor')
) as given (handle, internal_role)
join public.members as member on member.discord_handle = given.handle;

-- Signs in as a test person: puts their user id in the JWT claims (what auth.uid() reads) and switches
-- to the authenticated role, as a request from the browser would.
create function pg_temp.sign_in(handle text)
returns void
language plpgsql
as $$
declare
	user_id uuid;
begin
	reset role;
	select auth_user_id into user_id from public.members where discord_handle = handle;
	perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
	set local role authenticated;
end;
$$;

-- Back to the database owner, with no signed-in user.
create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

-- A person's access to every module, as one object such as {"start": "edit", ...}.
create function pg_temp.access_of(handle text)
returns jsonb
language plpgsql
as $$
declare
	result jsonb;
begin
	perform pg_temp.sign_in(handle);
	select jsonb_object_agg(dashboard.module, private.access_level(dashboard.module)) into result
	from unnest(enum_range(null::public.dashboard_module)) as dashboard (module);
	perform pg_temp.sign_out();
	return result;
end;
$$;

-- Whether a person may read tickets.
create function pg_temp.tickets_of(handle text)
returns boolean
language plpgsql
as $$
declare
	result boolean;
begin
	perform pg_temp.sign_in(handle);
	result := private.can_read_tickets();
	perform pg_temp.sign_out();
	return result;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- RLS and grants (4)
-- ---------------------------------------------------------------------------------------------------

select is(
	(select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
	0,
	'RLS is enabled on every table in public'
);

select is(
	(
		select count(*)::int from (
			select table_name, null as column_name, privilege_type
			from information_schema.role_table_grants
			where grantee = 'anon' and table_schema = 'public'
			union all
			select table_name, column_name, privilege_type
			from information_schema.column_privileges
			where grantee = 'anon' and table_schema = 'public'
		) as granted
		-- The exceptions: what is live on the site, which its build reads (migration create_content), and a sent survey
		-- with its questions, which anyone with the link fills in (migration create_surveys).
		where table_name not in ('pages', 'page_versions', 'posts', 'post_partnerships', 'surveys', 'survey_questions')
			-- And reading these columns of the published events and their programme, which the build reads for the agenda
			-- (migrations site_reads_events_and_team and add_contribution_amount): never who made an event or who runs a
			-- part of its programme.
			and not (
				table_name = 'events'
				and privilege_type = 'SELECT'
				and column_name in (
					'id', 'slug', 'kind', 'status', 'photo_path', 'name', 'short_description', 'description', 'starts_at',
					'ends_at', 'place', 'is_weekly', 'signup_limit', 'contribution', 'contribution_cents', 'bring_along',
					'age_note'
				)
			)
			and not (
				table_name = 'programme_items'
				and privilege_type = 'SELECT'
				and column_name in ('id', 'event_id', 'starts_at', 'duration_minutes', 'title', 'note')
			)
	),
	0,
	'anon has no privilege on any table or column in public, except the live pages and posts, sent surveys and published events'
);

select is(
	(
		select count(*)::int
		from pg_proc
		where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
			and has_function_privilege('anon', oid, 'execute')
			-- The one exception: the public Thank you wall on Steun DAC (migration create_money), names and tiers only.
			and oid <> 'public.thank_you_wall()'::regprocedure
			-- And who wrote each published post, for the site's build (migration create_content).
			and oid <> 'public.post_authors()'::regprocedure
			-- And the forms of the site, which store a message without reading anything back (migration create_messages).
			and oid <> 'public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text)'::regprocedure
			-- And filling in a survey without an account (migration create_surveys).
			and oid <> 'public.submit_survey_response(bigint, public.survey_fill_mode, jsonb, text)'::regprocedure
			-- And who hosts each published event and who is in the team, for the site's build (migration
			-- site_reads_events_and_team).
			and oid <> 'public.event_hosts()'::regprocedure
			and oid <> 'public.team_members()'::regprocedure
			-- And who goes to an event and the places left, which the site loads in the browser (migration show_who_goes).
			and oid <> 'public.who_goes(text[])'::regprocedure
	),
	0,
	'anon cannot execute any function in public or private, except the Thank you wall, the post authors, the event hosts, the team, who goes, the forms and surveys'
);

select set_eq(
	$$
		select proname::text
		from pg_proc
		where pronamespace = 'private'::regnamespace
			and has_function_privilege('authenticated', oid, 'execute')
	$$,
	array['current_member_id', 'current_rank', 'access_level', 'can_read_tickets', 'is_con_staff', 'can_see_con',
		'is_web_developer', 'are_survey_items_valid', 'is_page_address', 'can_delete_notes', 'is_in_team',
		'may_hold_mailbox', 'can_use_mailbox', 'is_receipt_used', 'is_pictionary_picture_used', 'find_media_uses',
		'are_mail_addresses_valid', 'is_convention_staff'],
	'authenticated executes only the private helpers that policies and checks call'
);


-- ---------------------------------------------------------------------------------------------------
-- Access per module: every rank, every internal role and the combinations (17)
-- ---------------------------------------------------------------------------------------------------

select is(pg_temp.access_of('member'),
	'{"start": "edit", "events": "read", "cons": "none", "apps": "none", "members": "none", "money": "none", "content": "none", "messages": "none", "manage": "none", "me": "edit"}',
	'member: Start and Jij, Evenementen read');

select is(pg_temp.access_of('stand_staff'),
	'{"start": "edit", "events": "read", "cons": "none", "apps": "edit", "members": "none", "money": "none", "content": "none", "messages": "none", "manage": "none", "me": "edit"}',
	'stand-staff: Apps on top of what a member has');

select is(pg_temp.access_of('event_manager'),
	'{"start": "edit", "events": "edit", "cons": "edit", "apps": "edit", "members": "none", "money": "none", "content": "none", "messages": "none", "manage": "none", "me": "edit"}',
	'event manager: Evenementen and Cons edit');

select is(pg_temp.access_of('trial_yakuza'),
	'{"start": "edit", "events": "edit", "cons": "none", "apps": "edit", "members": "edit", "money": "none", "content": "read", "messages": "none", "manage": "none", "me": "edit"}',
	'trial yakuza: the same as a yakuza');

select is(pg_temp.access_of('yakuza'),
	'{"start": "edit", "events": "edit", "cons": "none", "apps": "edit", "members": "edit", "money": "none", "content": "read", "messages": "none", "manage": "none", "me": "edit"}',
	'yakuza: Evenementen and Leden edit, Inhoud read, no Geld');

select is(pg_temp.access_of('head_yakuza'),
	'{"start": "edit", "events": "edit", "cons": "edit", "apps": "edit", "members": "edit", "money": "edit", "content": "edit", "messages": "none", "manage": "edit", "me": "edit"}',
	'head yakuza: everything except Berichten');

select is(pg_temp.access_of('oyabun'),
	'{"start": "edit", "events": "edit", "cons": "edit", "apps": "edit", "members": "edit", "money": "edit", "content": "edit", "messages": "edit", "manage": "edit", "me": "edit"}',
	'oyabun: everything');

select is(pg_temp.access_of('member_editor'),
	'{"start": "edit", "events": "edit", "cons": "edit", "apps": "none", "members": "none", "money": "none", "content": "edit", "messages": "none", "manage": "none", "me": "edit"}',
	'member + editor: Evenementen, Cons and Inhoud edit');

select is(pg_temp.access_of('member_treasurer'),
	'{"start": "edit", "events": "read", "cons": "none", "apps": "none", "members": "none", "money": "edit", "content": "none", "messages": "none", "manage": "none", "me": "edit"}',
	'member + treasurer: Geld edit');

select is(pg_temp.access_of('member_web_developer'),
	'{"start": "edit", "events": "read", "cons": "none", "apps": "none", "members": "none", "money": "none", "content": "edit", "messages": "none", "manage": "none", "me": "edit"}',
	'member + web developer: Inhoud edit');

select is(pg_temp.access_of('stand_staff_editor'),
	'{"start": "edit", "events": "edit", "cons": "edit", "apps": "edit", "members": "none", "money": "none", "content": "edit", "messages": "none", "manage": "none", "me": "edit"}',
	'stand-staff + editor: Evenementen, Cons and Inhoud edit');

select is(pg_temp.access_of('yakuza_treasurer'),
	'{"start": "edit", "events": "edit", "cons": "none", "apps": "edit", "members": "edit", "money": "edit", "content": "read", "messages": "none", "manage": "none", "me": "edit"}',
	'yakuza + treasurer: Geld edit on top of the yakuza access');

select is(pg_temp.access_of('stand_staff_web_developer'),
	'{"start": "edit", "events": "read", "cons": "none", "apps": "edit", "members": "none", "money": "none", "content": "edit", "messages": "none", "manage": "none", "me": "edit"}',
	'stand-staff + web developer: Inhoud edit, Evenementen still read');

select is(pg_temp.access_of('oyabun_editor'),
	'{"start": "edit", "events": "edit", "cons": "edit", "apps": "edit", "members": "edit", "money": "edit", "content": "edit", "messages": "edit", "manage": "edit", "me": "edit"}',
	'oyabun + editor: a role never lowers access');

select is(
	(
		select jsonb_object_agg(dashboard.module, private.access_level(dashboard.module))
		from unnest(enum_range(null::public.dashboard_module)) as dashboard (module)
	),
	'{"start": "none", "events": "none", "cons": "none", "apps": "none", "members": "none", "money": "none", "content": "none", "messages": "none", "manage": "none", "me": "none"}',
	'nobody signed in: no access anywhere'
);

select pg_temp.sign_out();
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000015", "role": "authenticated"}', true);
set local role authenticated;
select is(
	(select jsonb_object_agg(module, access) from public.my_access()),
	'{"start": "none", "events": "none", "cons": "none", "apps": "none", "members": "none", "money": "none", "content": "none", "messages": "none", "manage": "none", "me": "none"}',
	'signed in without a members row: no access anywhere'
);

select pg_temp.sign_in('yakuza_treasurer');
select is(
	(select jsonb_object_agg(module, access) from public.my_access()),
	'{"start": "edit", "events": "edit", "cons": "none", "apps": "edit", "members": "edit", "money": "edit", "content": "read", "messages": "none", "manage": "none", "me": "edit"}',
	'my_access() returns the same as access_level for every module'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- Tickets: trial yakuza and up (8)
-- ---------------------------------------------------------------------------------------------------

select is(pg_temp.tickets_of('member'), false, 'member: no tickets');
select is(pg_temp.tickets_of('stand_staff'), false, 'stand-staff: no tickets');
select is(pg_temp.tickets_of('event_manager'), false, 'event manager: no tickets');
select is(pg_temp.tickets_of('trial_yakuza'), true, 'trial yakuza: tickets');
select is(pg_temp.tickets_of('yakuza'), true, 'yakuza: tickets');
select is(pg_temp.tickets_of('head_yakuza'), true, 'head yakuza: tickets');
select is(pg_temp.tickets_of('oyabun'), true, 'oyabun: tickets');
select is(pg_temp.tickets_of('stand_staff_editor'), false, 'an internal role gives no tickets');


-- ---------------------------------------------------------------------------------------------------
-- Internal roles: who may give and take them (10)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('head_yakuza');
select lives_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role) select id, 'editor' from public.members where discord_handle = 'member' $$,
	'the head yakuza gives editor'
);
select throws_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role) select id, 'web_developer' from public.members where discord_handle = 'member' $$,
	'42501',
	null,
	'the head yakuza cannot give web_developer'
);
select throws_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role, granted_by) select id, 'treasurer', id from public.members where discord_handle = 'member' $$,
	'42501',
	null,
	'granted_by cannot be sent: it is always the signed-in member'
);
delete from public.member_internal_roles
where internal_role = 'web_developer' and member_id = (select id from public.members where discord_handle = 'member_web_developer');

select pg_temp.sign_in('oyabun');
select lives_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role) select id, 'web_developer' from public.members where discord_handle = 'member' $$,
	'the oyabun gives web_developer'
);

select pg_temp.sign_in('yakuza');
select throws_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role) select id, 'editor' from public.members where discord_handle = 'stand_staff' $$,
	'42501',
	null,
	'a yakuza (no Beheer) cannot give a role'
);

select pg_temp.sign_out();
select is(
	(
		select count(*)::int from public.member_internal_roles as held
		join public.members as holder on holder.id = held.member_id
		where holder.discord_handle = 'member_web_developer' and held.internal_role = 'web_developer'
	),
	1,
	'the head yakuza cannot take web_developer away'
);
select is(
	(
		select actor.discord_handle from public.audit_log as entry
		join public.members as actor on actor.id = entry.actor_member_id
		join public.members as subject on subject.id = entry.subject_member_id
		where entry.action = 'internal_role_granted' and subject.discord_handle = 'member' and entry.details ->> 'internal_role' = 'editor'
	),
	'head_yakuza',
	'giving a role writes an audit row with who gave it'
);

select pg_temp.sign_in('oyabun');
delete from public.member_internal_roles
where internal_role = 'web_developer' and member_id = (select id from public.members where discord_handle = 'member_web_developer');
select pg_temp.sign_out();
select is(
	(
		select count(*)::int from public.member_internal_roles as held
		join public.members as holder on holder.id = held.member_id
		where holder.discord_handle = 'member_web_developer' and held.internal_role = 'web_developer'
	),
	0,
	'the oyabun takes web_developer away'
);
select is(
	(
		select actor.discord_handle from public.audit_log as entry
		join public.members as actor on actor.id = entry.actor_member_id
		join public.members as subject on subject.id = entry.subject_member_id
		where entry.action = 'internal_role_revoked' and subject.discord_handle = 'member_web_developer'
	),
	'oyabun',
	'taking a role away writes an audit row with who did it'
);

select pg_temp.sign_in('member');
select is(
	(select count(*)::int from public.member_internal_roles),
	2,
	'a member without Beheer sees only his own roles'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- The audit log is append-only (6)
-- ---------------------------------------------------------------------------------------------------

select throws_ok(
	$$ update public.audit_log set action = 'changed' $$,
	'42501',
	'audit_log is append-only: rows cannot be changed or removed',
	'not even the database owner updates the audit log'
);
select throws_ok(
	$$ delete from public.audit_log $$,
	'42501',
	'audit_log is append-only: rows cannot be changed or removed',
	'not even the database owner deletes from the audit log'
);
select throws_ok(
	$$ truncate public.audit_log $$,
	'42501',
	'audit_log is append-only: rows cannot be changed or removed',
	'not even the database owner truncates the audit log'
);

select pg_temp.sign_in('oyabun');
select throws_ok(
	$$ insert into public.audit_log (action) values ('made_up') $$,
	'42501',
	null,
	'nobody inserts into the audit log from the browser, not even the oyabun'
);
select ok((select count(*) from public.audit_log) > 0, 'Beheer reads the audit log');

select pg_temp.sign_in('yakuza');
-- Leden reads the moderation steps (migration create_moderation), so only the steps of Beheer are counted here.
select is(
	(select count(*)::int from public.audit_log where action like 'internal_role%'),
	0,
	'without Beheer the audit log shows none of the steps of Beheer'
);
select pg_temp.sign_out();


-- ---------------------------------------------------------------------------------------------------
-- Members: what someone may read and change about himself (11)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('member');
select throws_ok(
	$$ update public.members set rank = 'oyabun' where discord_handle = 'member' $$,
	'42501',
	null,
	'a member cannot change his own rank'
);
select throws_ok(
	$$ update public.members set discord_id = '29999999999999999' where discord_handle = 'member' $$,
	'42501',
	null,
	'a member cannot change his own Discord ID'
);
select throws_ok(
	$$ update public.members set card_token = gen_random_uuid() where discord_handle = 'member' $$,
	'42501',
	null,
	'a member cannot change his own card token'
);
select throws_ok(
	$$ update public.members set auth_user_id = null where discord_handle = 'member' $$,
	'42501',
	null,
	'a member cannot unlink his own Auth user'
);
select throws_ok(
	$$ update public.members set discord_name = 'Someone else', discord_avatar_url = null where discord_handle = 'member' $$,
	'42501',
	null,
	'a member cannot change what comes from Discord'
);
select lives_ok(
	$$ update public.members set display_name = 'Name S.', favourite_anime = 'Frieren', card_photo = 'amelia', show_on_thank_you_wall = true, about = 'Ik kijk vooral slice of life.' where discord_handle = 'member' $$,
	'a member changes his own profile fields'
);
select throws_ok(
	$$ update public.members set about = repeat('a', 201) where discord_handle = 'member' $$,
	'23514',
	null,
	'what a member writes about themselves fits on a card: at most 200 characters'
);
update public.members set favourite_anime = 'Changed by someone else', about = 'Changed by someone else' where discord_handle = 'yakuza';
select is((select count(*)::int from public.members), 1, 'a member without Leden sees only himself');

select pg_temp.sign_in('yakuza');
select is(
	(select count(*)::int from public.members where discord_id like '20000000000000%'),
	14,
	'a yakuza (Leden edit) sees every member'
);
select pg_temp.sign_out();

select is(
	(select favourite_anime from public.members where discord_handle = 'member'),
	'Frieren',
	'the member''s own change was saved'
);
select is(
	(select favourite_anime from public.members where discord_handle = 'yakuza'),
	null,
	'a member cannot change someone else''s profile'
);
select is(
	(select about from public.members where discord_handle = 'member'),
	'Ik kijk vooral slice of life.',
	'a member writes their own words for the back of their card'
);
select is(
	(select about from public.members where discord_handle = 'yakuza'),
	null,
	'a member cannot write someone else''s words'
);

set local role anon;
select throws_ok($$ select * from public.members $$, '42501', null, 'anon cannot read members');
reset role;


-- ---------------------------------------------------------------------------------------------------
-- Signing in with Discord (3)
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values (
	'b0000000-0000-4000-8000-000000000001',
	'discord-new@test.invalid',
	'{"provider": "discord", "providers": ["discord"]}',
	'{"provider_id": "300000000000000001", "full_name": "new_handle", "custom_claims": {"global_name": "New Name"}, "avatar_url": "https://cdn.discordapp.com/avatars/1.png"}'
);
select results_eq(
	$$ select discord_name, discord_handle, rank::text from public.members where auth_user_id = 'b0000000-0000-4000-8000-000000000001' $$,
	$$ values ('New Name', 'new_handle', 'member') $$,
	'a first Discord sign-in creates a member with the Discord name, handle and rank member'
);

insert into public.members (discord_id, discord_name, discord_handle, rank)
values ('300000000000000002', 'Known Name', 'known_handle', 'yakuza');
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values (
	'b0000000-0000-4000-8000-000000000002',
	'discord-known@test.invalid',
	'{"provider": "discord", "providers": ["discord"]}',
	'{"provider_id": "300000000000000002", "full_name": "known_handle", "custom_claims": {"global_name": "Known Name"}}'
);
select results_eq(
	$$ select auth_user_id, rank::text from public.members where discord_id = '300000000000000002' $$,
	$$ values ('b0000000-0000-4000-8000-000000000002'::uuid, 'yakuza') $$,
	'a sign-in with a known Discord ID links the existing member and keeps his rank'
);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values (
	'b0000000-0000-4000-8000-000000000003',
	'email-forged@test.invalid',
	'{"provider": "email", "providers": ["email"]}',
	'{"provider_id": "300000000000000003", "full_name": "forged"}'
);
select is(
	(select count(*)::int from public.members where discord_id = '300000000000000003'),
	0,
	'an e-mail sign-up with a made-up provider_id creates no member'
);


-- ---------------------------------------------------------------------------------------------------
-- Notifications, preferences and push subscriptions: own rows only (9)
-- ---------------------------------------------------------------------------------------------------

insert into public.notifications (member_id, kind, title)
select id, 'events', 'Nieuwe meetup' from public.members where discord_handle = 'member';

select pg_temp.sign_in('member');
select lives_ok(
	$$ update public.notifications set read_at = now() $$,
	'a member marks his own notification as read'
);
select throws_ok(
	$$ update public.notifications set title = 'Changed' $$,
	'42501',
	null,
	'a member cannot change anything else about a notification'
);
select lives_ok(
	$$ insert into public.notification_preferences (kind, push) values ('surveys', false) $$,
	'a member saves his own notification preference'
);
select lives_ok(
	$$ insert into public.push_subscriptions (endpoint, p256dh_key, auth_secret) values ('https://push.test/1', 'key', 'secret') $$,
	'a member adds his own push subscription'
);
select throws_ok(
	$$ insert into public.push_subscriptions (member_id, endpoint, p256dh_key, auth_secret) select id, 'https://push.test/2', 'key', 'secret' from public.members where discord_handle = 'yakuza' $$,
	'42501',
	null,
	'a member cannot add a push subscription for someone else'
);

select pg_temp.sign_in('oyabun');
select is(
	(select count(*)::int from public.notifications) + (select count(*)::int from public.notification_preferences) + (select count(*)::int from public.push_subscriptions),
	0,
	'someone else, even the oyabun, sees none of these rows'
);
delete from public.push_subscriptions;
update public.notifications set read_at = null;

select pg_temp.sign_out();
select ok(
	-- Only the notification inserted above: the roles given to this member earlier each sent one too.
	(select read_at is not null from public.notifications as notification join public.members as member on member.id = notification.member_id where member.discord_handle = 'member' and notification.kind = 'events'),
	'someone else cannot change another member''s notification'
);
select is((select count(*)::int from public.push_subscriptions), 1, 'someone else cannot remove another member''s push subscription');

select pg_temp.sign_in('member');
delete from public.push_subscriptions;
select pg_temp.sign_out();
select is((select count(*)::int from public.push_subscriptions), 0, 'a member removes his own push subscription');


-- ---------------------------------------------------------------------------------------------------
-- The access table: fixed cells cannot change, whoever tries; only Beheer reads it (10). Last,
-- because one test changes a free cell.
-- ---------------------------------------------------------------------------------------------------

select throws_ok(
	$$ update public.module_access set access = 'read' where rank = 'member' and module = 'start' $$,
	'23514',
	null,
	'Start stays edit for every rank'
);
select throws_ok(
	$$ update public.module_access set access = 'edit' where internal_role = 'editor' and module = 'me' $$,
	'23514',
	null,
	'Jij comes from the rank: an internal role cannot get it'
);
select throws_ok(
	$$ update public.module_access set access = 'read' where rank = 'head_yakuza' and module = 'messages' $$,
	'23514',
	null,
	'Berichten stays closed for everyone but the oyabun'
);
select throws_ok(
	$$ update public.module_access set access = 'none' where rank = 'oyabun' and module = 'messages' $$,
	'23514',
	null,
	'the oyabun keeps Berichten'
);
select throws_ok(
	$$ delete from public.module_access where rank = 'yakuza' and module = 'me' $$,
	'23514',
	null,
	'a fixed cell cannot be removed'
);
select throws_ok(
	$$ update public.module_access set module = 'events' where rank = 'member' and module = 'start' $$,
	'23514',
	null,
	'a cell cannot move to another module'
);
select lives_ok(
	$$ update public.module_access set access = 'edit' where rank = 'member' and module = 'events' $$,
	'a cell that is not fixed can change'
);

select pg_temp.sign_in('oyabun');
select throws_ok(
	$$ update public.module_access set access = 'edit' where rank = 'member' and module = 'money' $$,
	'42501',
	null,
	'nobody changes the access table from the browser yet, not even the oyabun'
);
select is((select count(*)::int from public.module_access), 100, 'Beheer reads the whole access table');

select pg_temp.sign_in('yakuza');
select is((select count(*)::int from public.module_access), 0, 'without Beheer the access table is not readable');
select pg_temp.sign_out();

-- The card token is the secret behind the QR code: nobody reads it through the table, a member gets only their own.
select pg_temp.sign_in('yakuza');
select throws_ok(
	$$ select card_token from public.members $$,
	'42501',
	null,
	'even Leden cannot read card tokens through the table'
);
select isnt((select public.my_card_token()), null, 'a member gets their own card token');
select pg_temp.sign_out();

select * from finish();

rollback;
