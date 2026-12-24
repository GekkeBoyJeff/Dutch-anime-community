-- pgTAP tests for removing a note about a member (migration add_note_removal): a yakuza archives their own note (the
-- row stays, nobody but the three who delete notes reads it any more) and cannot remove someone else's, a head yakuza,
-- the oyabun and a web developer delete any note for real (an active one or an archived one), a web developer without
-- Leden reads and removes nothing, read-only Leden and a member cannot remove one, nobody un-archives, edits or adds an
-- archived note through the API, and the moderation log has the same step for both ways. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(36);

-- ---------------------------------------------------------------------------------------------------
-- Test people, notes and helpers
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c1000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-nr' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 8) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4100000000000000' || lpad(person.number::text, 2, '0'),
	('c1000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'nr_member', 'member'),
		(2, 'nr_yakuza', 'yakuza'),
		(3, 'nr_yakuza2', 'yakuza'),
		(4, 'nr_head', 'head_yakuza'),
		(5, 'nr_oyabun', 'oyabun'),
		(6, 'nr_webdev', 'yakuza'),
		(7, 'nr_reader', 'stand_staff'),
		(8, 'nr_webdev_only', 'member')
) as person (number, handle, rank);

-- A web developer who is also a yakuza, so Leden is open to them, and one who is a member, without Leden; a stand staff
-- member who reads Leden through the editor role, given read access to it here.
insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle in ('nr_webdev', 'nr_webdev_only');
insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor' from public.members where discord_handle = 'nr_reader';
update public.module_access set access = 'read' where internal_role = 'editor' and module = 'members';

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

-- Five notes about the member written by the yakuza, and one by the other yakuza.
insert into public.member_notes (member_id, body, written_by)
select pg_temp.member_id('nr_member'), body, pg_temp.member_id('nr_yakuza')
from unnest(array['Eerste', 'Tweede', 'Derde', 'Vierde', 'Vijfde']) as body;
insert into public.member_notes (member_id, body, written_by)
values (pg_temp.member_id('nr_member'), 'Zesde', pg_temp.member_id('nr_yakuza2'));

-- The ids, kept as the database owner: a note that is archived or deleted can no longer be looked up by its text.
create temporary table notes as
select body, id from public.member_notes where body in ('Eerste', 'Tweede', 'Derde', 'Vierde', 'Vijfde', 'Zesde');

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

select has_column('public', 'member_notes', 'archived_at', 'a note has the moment it was archived');
select has_column('public', 'member_notes', 'archived_by', 'and who archived it');
select has_function('public', 'remove_member_note', array['bigint'], 'remove_member_note() exists');


-- ---------------------------------------------------------------------------------------------------
-- A yakuza archives
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('nr_yakuza');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Eerste')), 'a yakuza removes their own note');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 0, 'it is gone for them');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Eerste')),
	'P0002',
	null,
	'and they cannot reach it any more'
);
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Zesde')),
	'42501',
	null,
	'a yakuza cannot remove a note someone else wrote'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Eerste'), 'but the row is still in the database');
select is(
	(select archived_by from public.member_notes where id = pg_temp.kept_note('Eerste')),
	pg_temp.member_id('nr_yakuza'),
	'archived by the yakuza'
);
select ok((select archived_at is not null from public.member_notes where id = pg_temp.kept_note('Eerste')), 'with when');

select pg_temp.sign_in('nr_yakuza2');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 0, 'another yakuza does not read it');
select is((select count(*)::int from public.member_notes), 5, 'and still reads the five active notes');

select pg_temp.sign_in('nr_head');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 1, 'a head yakuza reads the archived note');
select pg_temp.sign_in('nr_oyabun');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 1, 'the oyabun reads it');
select pg_temp.sign_in('nr_webdev');
select is((select count(*)::int from public.member_notes where id = pg_temp.kept_note('Eerste')), 1, 'a web developer reads it');

select pg_temp.sign_in('nr_yakuza');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Derde')), 'a yakuza removes a second note');


-- ---------------------------------------------------------------------------------------------------
-- The three delete
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('nr_head');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Tweede')), 'a head yakuza removes an active note');
select pg_temp.sign_in('nr_oyabun');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Eerste')), 'the oyabun removes an archived note');
select pg_temp.sign_in('nr_webdev');
select lives_ok(format('select public.remove_member_note(%s)', pg_temp.kept_note('Vierde')), 'a web developer removes an active note');
select throws_ok('select public.remove_member_note(-1)', 'P0002', null, 'a note that does not exist cannot be removed');

select pg_temp.sign_out();
select ok(not pg_temp.is_stored('Tweede'), 'the head yakuza deleted it');
select ok(not pg_temp.is_stored('Eerste'), 'the oyabun deleted the archived note');
select ok(not pg_temp.is_stored('Vierde'), 'the web developer deleted it');


-- ---------------------------------------------------------------------------------------------------
-- Who cannot
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('nr_reader');
select is((select count(*)::int from public.member_notes), 2, 'read-only Leden reads the active notes only');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'read-only Leden cannot remove a note'
);

select pg_temp.sign_in('nr_webdev_only');
select is((select count(*)::int from public.member_notes), 0, 'a web developer without Leden reads no note, archived ones included');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'and cannot remove one'
);

select pg_temp.sign_in('nr_member');
select throws_ok(
	format('select public.remove_member_note(%s)', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'a member cannot remove a note'
);

select pg_temp.sign_in('nr_yakuza');
select throws_ok(
	format('update public.member_notes set body = ''x'' where id = %s', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'nobody edits a note through the API'
);
select throws_ok(
	format('delete from public.member_notes where id = %s', pg_temp.kept_note('Vijfde')),
	'42501',
	null,
	'nor deletes one past the function'
);

select throws_ok(
	format(
		'insert into public.member_notes (member_id, body, archived_at, archived_by) values (%s, ''x'', now(), %s)',
		pg_temp.member_id('nr_member'),
		pg_temp.member_id('nr_yakuza')
	),
	'42501',
	null,
	'nor adds a note that is archived already'
);

select pg_temp.sign_in('nr_head');
select throws_ok(
	format('update public.member_notes set archived_at = null, archived_by = null where id = %s', pg_temp.kept_note('Derde')),
	'42501',
	null,
	'not even a head yakuza un-archives a note'
);

select pg_temp.sign_out();
select ok(pg_temp.is_stored('Vijfde'), 'the note they tried stays');


-- ---------------------------------------------------------------------------------------------------
-- The moderation log
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format(
		'select actor_member_id from public.audit_log where action = ''note_removed'' and subject_member_id = %s order by id',
		pg_temp.member_id('nr_member')
	),
	format(
		'values (%s::bigint), (%s::bigint), (%s::bigint), (%s::bigint)',
		pg_temp.member_id('nr_yakuza'),
		pg_temp.member_id('nr_yakuza'),
		pg_temp.member_id('nr_head'),
		pg_temp.member_id('nr_webdev')
	),
	'archiving and deleting an active note are the same step, by who did it'
);
select is(
	(select count(*)::int from public.audit_log where action <> 'note_added' and action <> 'note_removed' and subject_member_id = pg_temp.member_id('nr_member')),
	0,
	'with no other step that shows a note was only archived, also not when the archived note was deleted'
);

select pg_temp.sign_in('nr_yakuza2');
select is((select count(*)::int from public.audit_log where action = 'note_removed'), 4, 'Leden reads the removals in its log');

select pg_temp.sign_out();

select * from finish();

rollback;
