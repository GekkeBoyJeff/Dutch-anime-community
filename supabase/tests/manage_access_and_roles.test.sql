-- pgTAP tests for Beheer (migration manage_access_and_roles): who may change the access table and that a change works
-- at once, the fixed cells (also the oyabun's Beheer), that nobody takes away their own Beheer (through a cell or a
-- role), that only the oyabun gives or takes web_developer, a log row for every change, who reads the log, that
-- Beheer reads every member, and the notification for a new role. Everything runs in one transaction that is rolled
-- back at the end.

begin;

select plan(34);

-- Test people, created as the database owner so RLS does not get in the way. All are called Name Surname, so the
-- notification starts with "Name gaf je …".
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-manage' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 6) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('4000000000000000001', 'c0000000-0000-4000-8000-000000000001', 'Name Surname', 'manage_member', 'member'),
	('4000000000000000002', 'c0000000-0000-4000-8000-000000000002', 'Name Surname', 'manage_yakuza', 'yakuza'),
	('4000000000000000003', 'c0000000-0000-4000-8000-000000000003', 'Name Surname', 'manage_head', 'head_yakuza'),
	('4000000000000000004', 'c0000000-0000-4000-8000-000000000004', 'Name Surname', 'manage_oyabun', 'oyabun'),
	('4000000000000000005', 'c0000000-0000-4000-8000-000000000005', 'Name Surname', 'manage_editor', 'stand_staff'),
	('4000000000000000006', 'c0000000-0000-4000-8000-000000000006', 'Name Surname', 'manage_web_developer', 'stand_staff');

insert into public.member_internal_roles (member_id, internal_role)
select member.id, given.internal_role::public.internal_role
from (
	values
		('manage_editor', 'editor'),
		('manage_web_developer', 'web_developer')
) as given (handle, internal_role)
join public.members as member on member.discord_handle = given.handle;

-- Signs in as a test person: their user id in the JWT claims (what auth.uid() reads), as the authenticated role.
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

-- The id of one cell of the access table, for the list that save_module_access() takes.
create function pg_temp.cell(cell_rank text, cell_role text, cell_module text)
returns bigint
language sql
as $$
	select id from public.module_access
	where rank is not distinct from cell_rank::public.member_rank
		and internal_role is not distinct from cell_role::public.internal_role
		and module = cell_module::public.dashboard_module;
$$;

-- One change for save_module_access(), as the browser sends it.
create function pg_temp.change(cell_id bigint, new_access text)
returns jsonb
language sql
as $$
	select jsonb_build_array(jsonb_build_object('id', cell_id, 'access', new_access));
$$;

-- The cell ids are looked up before anyone signs in: the test people without Beheer cannot read the table.
create temporary table cells as
select
	pg_temp.cell('yakuza', null, 'money') as yakuza_money,
	pg_temp.cell('member', null, 'start') as member_start,
	pg_temp.cell('yakuza', null, 'messages') as yakuza_messages,
	pg_temp.cell('oyabun', null, 'manage') as oyabun_manage,
	pg_temp.cell('head_yakuza', null, 'manage') as head_manage,
	pg_temp.cell('head_yakuza', null, 'members') as head_members,
	pg_temp.cell(null, 'editor', 'manage') as editor_manage;
grant select on cells to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- Changing a cell (8)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('manage_yakuza');
select throws_ok(
	$$ select public.save_module_access(pg_temp.change((select yakuza_money from cells), 'edit')) $$,
	'42501',
	null,
	'without Beheer nobody changes the access table'
);
select throws_ok(
	$$ update public.module_access set access = 'edit' where id = (select yakuza_money from cells) $$,
	'42501',
	null,
	'nobody updates the access table directly, outside save_module_access'
);

select pg_temp.sign_in('manage_head');
select lives_ok(
	$$ select public.save_module_access(pg_temp.change((select yakuza_money from cells), 'read')) $$,
	'the hoofd yakuza changes a cell'
);

select pg_temp.sign_out();
select is(
	(select access::text from public.module_access where id = (select yakuza_money from cells)),
	'read',
	'the cell has its new access'
);

select pg_temp.sign_in('manage_yakuza');
select is(
	(select access::text from public.my_access() where module = 'money'),
	'read',
	'the change works at once for everyone with that rank'
);

select pg_temp.sign_out();
select is(
	(
		select entry.details
		from public.audit_log as entry
		join public.members as actor on actor.id = entry.actor_member_id
		where entry.action = 'module_access_changed' and actor.discord_handle = 'manage_head'
	),
	'{"rank": "yakuza", "internal_role": null, "module": "money", "from": "none", "to": "read"}'::jsonb,
	'a changed cell writes a log row with who did it, the cell and both values'
);

select pg_temp.sign_in('manage_head');
select lives_ok(
	$$ select public.save_module_access(pg_temp.change((select yakuza_money from cells), 'read')) $$,
	'saving a cell with the access it already has is fine'
);

select pg_temp.sign_out();
select is(
	-- Only this test's rows: now() is the start of this transaction, and the log keeps rows from earlier use.
	(select count(*)::int from public.audit_log where action = 'module_access_changed' and created_at = now()),
	1,
	'a cell that did not change writes no log row'
);


-- ---------------------------------------------------------------------------------------------------
-- Fixed cells and your own Beheer (7)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('manage_head');
select throws_ok(
	$$ select public.save_module_access(pg_temp.change((select member_start from cells), 'none')) $$,
	'23514',
	null,
	'Start stays edit for every rank'
);
select throws_ok(
	$$ select public.save_module_access(pg_temp.change((select yakuza_messages from cells), 'read')) $$,
	'23514',
	null,
	'Berichten stays for the oyabun alone'
);
select throws_ok(
	$$ select public.save_module_access(pg_temp.change((select oyabun_manage from cells), 'none')) $$,
	'23514',
	null,
	'nobody takes Beheer away from the oyabun'
);
select throws_ok(
	$$ select public.save_module_access(pg_temp.change((select head_manage from cells), 'read')) $$,
	'23514',
	'save_module_access: you cannot take away your own access to Beheer',
	'the hoofd yakuza cannot take away their own Beheer'
);
select throws_ok(
	$$ select public.save_module_access(
		pg_temp.change((select yakuza_money from cells), 'edit') || pg_temp.change((select head_manage from cells), 'none')
	) $$,
	'23514',
	null,
	'a save that takes away your own Beheer is refused as a whole'
);

select pg_temp.sign_out();
select is(
	(select access::text from public.module_access where id = (select yakuza_money from cells)),
	'read',
	'… and none of its other changes stay'
);

select pg_temp.sign_in('manage_oyabun');
select throws_ok(
	$$ select public.save_module_access(pg_temp.change((select oyabun_manage from cells), 'read')) $$,
	'23514',
	null,
	'the oyabun cannot take away their own Beheer either'
);


-- ---------------------------------------------------------------------------------------------------
-- Beheer with read access, and who reads the log (6)
-- ---------------------------------------------------------------------------------------------------

-- The editor role gets read access to Beheer, as Beheer itself could set it.
select pg_temp.sign_out();
update public.module_access set access = 'read' where id = (select editor_manage from cells);

select pg_temp.sign_in('manage_editor');
select throws_ok(
	$$ select public.save_module_access(pg_temp.change((select yakuza_money from cells), 'edit')) $$,
	'42501',
	null,
	'Beheer with read access does not change the access table'
);
select ok(
	(select count(*) from public.audit_log where action = 'module_access_changed') > 0,
	'Beheer with read access reads the changes of the access table'
);

select pg_temp.sign_in('manage_head');
select ok(
	(select count(*) from public.audit_log where action = 'internal_role_granted') > 0,
	'the hoofd yakuza reads the whole log'
);

select pg_temp.sign_in('manage_yakuza');
select is(
	(select count(*)::int from public.audit_log where action in ('module_access_changed', 'internal_role_granted')),
	0,
	'a yakuza (Leden, no Beheer) reads no steps of Beheer'
);

select pg_temp.sign_in('manage_member');
select is((select count(*)::int from public.audit_log), 0, 'a member reads nothing of the log');

select pg_temp.sign_in('manage_web_developer');
select is((select count(*)::int from public.audit_log), 0, 'a web developer (no Beheer, no Leden) reads nothing of the log');


-- ---------------------------------------------------------------------------------------------------
-- Beheer reads every member (2)
-- ---------------------------------------------------------------------------------------------------

-- Leden taken away from the hoofd yakuza, so only the Beheer policy is left to show the members.
select pg_temp.sign_out();
update public.module_access set access = 'none' where id = (select head_members from cells);

select pg_temp.sign_in('manage_head');
select is(
	(select count(*)::int from public.members where discord_handle like 'manage_%'),
	6,
	'Beheer reads every member, also without Leden'
);

select pg_temp.sign_in('manage_web_developer');
select is(
	(select count(*)::int from public.members where discord_handle like 'manage_%'),
	1,
	'without Beheer or Leden a member reads only themselves'
);


-- ---------------------------------------------------------------------------------------------------
-- Internal roles: web_developer, your own Beheer, the notification and the log (11)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('manage_head');
select throws_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role) select id, 'web_developer' from public.members where discord_handle = 'manage_member' $$,
	'42501',
	null,
	'the hoofd yakuza does not give web_developer'
);

delete from public.member_internal_roles
where internal_role = 'web_developer' and member_id = (select id from public.members where discord_handle = 'manage_web_developer');

select pg_temp.sign_out();
select is(
	(
		select count(*)::int from public.member_internal_roles as held
		join public.members as holder on holder.id = held.member_id
		where holder.discord_handle = 'manage_web_developer'
	),
	1,
	'the hoofd yakuza does not take web_developer away'
);

select pg_temp.sign_in('manage_oyabun');
select lives_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role) select id, 'web_developer' from public.members where discord_handle = 'manage_member' $$,
	'the oyabun gives web_developer'
);

select pg_temp.sign_in('manage_head');
select lives_ok(
	$$ insert into public.member_internal_roles (member_id, internal_role) select id, 'editor' from public.members where discord_handle = 'manage_yakuza' $$,
	'the hoofd yakuza gives the editor role'
);

select pg_temp.sign_out();
select is(
	(
		select notification.title || ' · ' || notification.body
		from public.notifications as notification
		join public.members as member on member.id = notification.member_id
		where member.discord_handle = 'manage_yakuza' and notification.kind = 'internal_roles'
	),
	'Je bent nu redacteur · Name gaf je de rol Redacteur. Je ziet nu Cons, Inhoud en Beheer.',
	'a new role sends a notification naming what it adds (a yakuza already plans events; the editor role reads Beheer here)'
);
select is(
	(
		select notification.body
		from public.notifications as notification
		join public.members as member on member.id = notification.member_id
		where member.discord_handle = 'manage_member' and notification.kind = 'internal_roles'
	),
	'Name gaf je de rol Web-developer. Je ziet nu Inhoud.',
	'the web developer is told about Inhoud'
);
select is(
	(
		select actor.discord_handle
		from public.audit_log as entry
		join public.members as actor on actor.id = entry.actor_member_id
		join public.members as subject on subject.id = entry.subject_member_id
		where entry.action = 'internal_role_granted' and subject.discord_handle = 'manage_yakuza'
	),
	'manage_head',
	'a given role writes a log row with who gave it'
);

-- The editor role now gives edit access to Beheer, the only Beheer the stand-staff editor has.
update public.module_access set access = 'edit' where id = (select editor_manage from cells);

select pg_temp.sign_in('manage_editor');
select throws_ok(
	$$ delete from public.member_internal_roles where member_id = (select id from public.members where discord_handle = 'manage_editor') $$,
	'23514',
	'member_internal_roles: you cannot take away your own access to Beheer',
	'nobody takes away their own role when it is what gives them Beheer'
);

select pg_temp.sign_in('manage_head');
select lives_ok(
	$$ delete from public.member_internal_roles where member_id = (select id from public.members where discord_handle = 'manage_editor') $$,
	'someone else with Beheer takes that role away'
);

select pg_temp.sign_out();
select is(
	(
		select actor.discord_handle
		from public.audit_log as entry
		join public.members as actor on actor.id = entry.actor_member_id
		join public.members as subject on subject.id = entry.subject_member_id
		where entry.action = 'internal_role_revoked' and subject.discord_handle = 'manage_editor'
	),
	'manage_head',
	'a removed role writes a log row with who removed it'
);

select ok(
	not has_function_privilege('anon', 'public.save_module_access(jsonb)', 'execute'),
	'someone who is not signed in cannot call save_module_access'
);

select * from finish();

rollback;
