-- pgTAP tests for what DAC does at a convention (migration replace_convention_kind_with_stand_and_events): the kind and
-- its type are gone; a convention has a stand, events or both and never neither, also when both are left out; Cons
-- ticks and changes them, and a member without Cons does not. How the conventions already there were carried over is
-- not tested here: a test starts after every migration, without the rows that were there before it. Everything runs
-- in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(14);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('stand_member');
select pg_temp.make_member('stand_cons', 'event_manager');

-- Runs an update as whoever is signed in, and says how many rows it changed: RLS hides a row instead of refusing it.
create function pg_temp.rows_changed(statement text)
returns integer
language plpgsql
as $$
declare
	changed integer;
begin
	execute statement;
	get diagnostics changed = row_count;
	return changed;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- The columns
-- ---------------------------------------------------------------------------------------------------

select hasnt_column('public', 'conventions', 'kind', 'a convention has no kind any more');
select hasnt_type('public', 'convention_kind', 'the type of the kind is gone');
select col_not_null('public', 'conventions', 'has_stand', 'whether DAC has a stand is always known');
select col_not_null('public', 'conventions', 'has_events', 'whether DAC runs events is always known');


-- ---------------------------------------------------------------------------------------------------
-- A stand, events or both, never neither
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('stand_cons');

select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, place) values ('Heroes Made in Asia pgtap', 'HM', true, 'Gorinchem') $$,
	'Cons makes a convention with a stand alone'
);
select lives_ok(
	$$ insert into public.conventions (name, short_name, has_events, place) values ('Castlefest pgtap', 'CF', true, 'Lisse') $$,
	'Cons makes a convention with events alone'
);
select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Dutch Comic Con pgtap', 'DCC', true, true, 'Jaarbeurs Utrecht') $$,
	'Cons makes a convention with a stand and events'
);
select results_eq(
	$$ select name, has_stand, has_events from public.conventions where name like '%pgtap' order by name $$,
	$$ values ('Castlefest pgtap', false, true), ('Dutch Comic Con pgtap', true, true), ('Heroes Made in Asia pgtap', true, false) $$,
	'what is left out is off'
);
select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Elfia pgtap', 'EL', false, false, 'Haarzuilens') $$,
	'23514',
	null,
	'a convention where DAC does neither is refused'
);
select throws_ok(
	$$ insert into public.conventions (name, short_name, place) values ('Elfia pgtap', 'EL', 'Haarzuilens') $$,
	'23514',
	null,
	'so is one that leaves both out'
);
select is(
	pg_temp.rows_changed('update public.conventions set has_stand = false where name = ''Dutch Comic Con pgtap'''),
	1,
	'Cons changes what DAC does at a convention'
);
select throws_ok(
	$$ update public.conventions set has_events = false where name = 'Dutch Comic Con pgtap' $$,
	'23514',
	null,
	'but never to neither'
);


-- ---------------------------------------------------------------------------------------------------
-- Only Cons
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('stand_member');

select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, place) values ('Elfia pgtap', 'EL', true, 'Haarzuilens') $$,
	'42501',
	null,
	'a member without Cons makes no convention'
);
select is(
	pg_temp.rows_changed('update public.conventions set has_stand = true'),
	0,
	'nor changes what DAC does at one'
);

select * from finish();
rollback;
