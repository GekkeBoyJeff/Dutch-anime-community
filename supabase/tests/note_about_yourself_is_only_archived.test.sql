-- pgTAP tests for removing a note about yourself (migration note_about_yourself_is_only_archived): the oyabun archives
-- an active note about themselves instead of deleting it (the row stays, archived by them) and still reads it, cannot
-- remove it once it is archived, and a head yakuza then deletes it for good; the log has one "note_removed" for it. A
-- web developer archives a note about themselves too. Everything runs in one transaction that is rolled back.

begin;

select plan(13);

-- ---------------------------------------------------------------------------------------------------
-- Test people, notes and helpers
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c2000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-ns' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4200000000000000' || lpad(person.number::text, 2, '0'),
	('c2000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ns_yakuza', 'yakuza'),
		(2, 'ns_head', 'head_yakuza'),
		(3, 'ns_oyabun', 'oyabun'),
		(4, 'ns_webdev', 'yakuza')
) as person (number, handle, rank);

-- A web developer who is also a yakuza, so Leden is open to them.
insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'ns_webdev';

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

create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

-- Lookups as the database owner (security definer), so they also work while signed in.
create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

-- Notes written by the yakuza: two about the oyabun and one about the web developer.
insert into public.member_notes (member_id, body, written_by)
values
	(pg_temp.member_id('ns_oyabun'), 'Over de oyabun', pg_temp.member_id('ns_yakuza')),
	(pg_temp.member_id('ns_oyabun'), 'Nog een over de oyabun', pg_temp.member_id('ns_yakuza')),
	(pg_temp.member_id('ns_webdev'), 'Over de web developer', pg_temp.member_id('ns_yakuza'));

-- The ids, kept as the database owner: a note that is archived or deleted can no longer be looked up by its text.
create temporary table notes as
select body, id from public.member_notes
where body in ('Over de oyabun', 'Nog een over de oyabun', 'Over de web developer');

create function pg_temp.kept_note(note_body text)
returns bigint
language sql
security definer
as $$
	select id from notes where body = note_body;
$$;

-- Whether a note's row is still in the database, read as the database owner.
create function pg_temp.is_stored(note_body text)
returns boolean
language sql
security definer
as $$
	select exists (select 1 from public.member_notes where id = pg_temp.kept_note(note_body));
$$;


-- ---------------------------------------------------------------------------------------------------
-- The oyabun archives a note about themselves
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ns_oyabun');
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de oyabun')),
	'the oyabun removes a note about themselves'
);
select is(
	(select count(*)::int from public.member_notes where id = pg_temp.kept_note('Over de oyabun') and archived_at is not null),
	1,
	'and still reads it, as an archived note'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Over de oyabun'), 'the row is still in the database');
select is(
	(select archived_by from public.member_notes where id = pg_temp.kept_note('Over de oyabun')),
	pg_temp.member_id('ns_oyabun'),
	'archived by the oyabun'
);

select pg_temp.sign_in('ns_oyabun');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de oyabun')),
	'42501',
	null,
	'the oyabun cannot remove the archived note about themselves'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Over de oyabun'), 'so it stays');


-- ---------------------------------------------------------------------------------------------------
-- Another of the three deletes it
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ns_head');
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de oyabun')),
	'a head yakuza removes the archived note about the oyabun'
);
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Nog een over de oyabun')),
	'and an active one'
);

select pg_temp.sign_out();
select ok(not pg_temp.is_stored('Over de oyabun'), 'the archived note is deleted for good');
select ok(not pg_temp.is_stored('Nog een over de oyabun'), 'the active one too');


-- ---------------------------------------------------------------------------------------------------
-- A web developer
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ns_webdev');
select lives_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Over de web developer')),
	'a web developer removes a note about themselves'
);

select pg_temp.sign_out();
select is(
	(select archived_by from public.member_notes where id = pg_temp.kept_note('Over de web developer')),
	pg_temp.member_id('ns_webdev'),
	'which archives it'
);


-- ---------------------------------------------------------------------------------------------------
-- The moderation log
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format(
		'select actor_member_id from public.audit_log where action = ''note_removed'' and subject_member_id = %s order by id',
		pg_temp.member_id('ns_oyabun')
	),
	format(
		'values (%s::bigint), (%s::bigint)',
		pg_temp.member_id('ns_oyabun'),
		pg_temp.member_id('ns_head')
	),
	'one "note_removed" per note about the oyabun: the archived one by the oyabun, the active one by the head yakuza'
);

select * from finish();

rollback;
