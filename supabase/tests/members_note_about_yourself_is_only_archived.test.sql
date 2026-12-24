-- pgTAP tests for removing a note about yourself (migration note_about_yourself_is_only_archived): the oyabun archives
-- an active note about themselves instead of deleting it (the row stays, archived by them) and still reads it, cannot
-- remove it once it is archived, and a head yakuza then deletes it for good; the log has one "note_removed" for it. A
-- web developer archives a note about themselves too. Everything runs in one transaction that is rolled back.

begin;
\ir test_people.psql

select plan(13);

-- ---------------------------------------------------------------------------------------------------
-- Test people, notes and helpers
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('ns_yakuza', 'yakuza');
select pg_temp.make_member('ns_head', 'head_yakuza');
select pg_temp.make_member('ns_oyabun', 'oyabun');
select pg_temp.make_member('ns_webdev', 'yakuza', 'web_developer');

-- A web developer who is also a yakuza, so Leden is open to them.
-- Notes written by the yakuza: two about the oyabun and one about the web developer.
insert into public.member_notes (member_id, body, written_by)
values
	(pg_temp.member_id('ns_oyabun'), 'Over de oyabun', pg_temp.member_id('ns_yakuza')),
	(pg_temp.member_id('ns_oyabun'), 'Nog een over de oyabun', pg_temp.member_id('ns_yakuza')),
	(pg_temp.member_id('ns_webdev'), 'Over de web developer', pg_temp.member_id('ns_yakuza'));

-- The ids, kept as the database owner, so a check still finds a note's id after the note itself is deleted.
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
