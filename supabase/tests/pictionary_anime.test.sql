-- pgTAP tests for Anime Pictionary's hints (migration create_pictionary_anime): RLS is on; stand-staff and an event
-- manager read the hints, add an anime and change one with the upsert the game sends; a member and someone with only an
-- internal role (editor) read nothing and write nothing, and with read access to Apps that editor reads but saves
-- nothing; nobody removes a row or changes the anime a sequel shares; the wiki must be a fandom.com host and an anime
-- has exactly three hints; every anime of the hints file came in.
-- Everything runs in one transaction that is rolled back at the end. The migration's own rows are already there, so the
-- test rows use MAL ids no anime has (900000001 and up).

begin;

select plan(19);

-- ---------------------------------------------------------------------------------------------------
-- Test people, and two rows, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9200000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-pictionary-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7920000000000000' || person.number,
	('e9200000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'pa_stand_staff', 'stand_staff'),
		(2, 'pa_event_manager', 'event_manager'),
		(3, 'pa_member', 'member'),
		(4, 'pa_editor', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor' from public.members where discord_handle = 'pa_editor';

insert into public.pictionary_anime (mal_id, wiki, hints)
values (900000001, 'pgtap.fandom.com', '[{"text": "Een", "search": "One", "icon": "Star"}, {"text": "Twee", "search": "Two", "icon": "Star"}, {"text": "Drie", "search": "Three", "icon": "Star"}]');

insert into public.pictionary_anime (mal_id, hints_from)
values (900000002, 900000001);

-- Signs in as a test person for the statements that follow.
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


-- ---------------------------------------------------------------------------------------------------
-- RLS and the shape of a row
-- ---------------------------------------------------------------------------------------------------

select ok(
	(select relrowsecurity from pg_class where oid = 'public.pictionary_anime'::regclass),
	'RLS is on for pictionary_anime'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, wiki) values (900000003, 'evil.example.com') $$,
	'23514', null, 'a wiki outside fandom.com is refused'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, hints) values (900000003, '[{"text": "Een", "search": "One", "icon": "Star"}]') $$,
	'23514', null, 'an anime with one hint instead of three is refused'
);


-- ---------------------------------------------------------------------------------------------------
-- Stand-staff and the event manager: read, add, change
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('pa_stand_staff');
select is(
	(select wiki from public.pictionary_anime where mal_id = 900000001),
	'pgtap.fandom.com',
	'stand-staff reads the hints'
);
select lives_ok(
	$$ insert into public.pictionary_anime (mal_id, wiki, hints)
	values (900000004, 'other.fandom.com', '[{"text": "Een", "search": "One", "icon": "Star"}, {"text": "Twee", "search": "Two", "icon": "Star"}, {"text": "Drie", "search": "Three", "portrait": {"name": "Someone", "file": "b1-x.png"}}]')
	on conflict (mal_id) do update set mal_id = excluded.mal_id, wiki = excluded.wiki, hints = excluded.hints $$,
	'stand-staff adds an anime with the upsert the game sends'
);

select pg_temp.sign_in('pa_event_manager');
select lives_ok(
	$$ insert into public.pictionary_anime (mal_id, wiki, hints)
	values (900000001, 'changed.fandom.com', '[{"text": "Vier", "search": "Four", "icon": "Star"}, {"text": "Twee", "search": "Two", "icon": "Star"}, {"text": "Drie", "search": "Three", "icon": "Star"}]')
	on conflict (mal_id) do update set mal_id = excluded.mal_id, wiki = excluded.wiki, hints = excluded.hints $$,
	'the event manager changes an anime with the upsert the game sends'
);
select is(
	(select hints -> 0 ->> 'text' from public.pictionary_anime where mal_id = 900000001),
	'Vier',
	'the change is saved'
);
select throws_ok(
	$$ update public.pictionary_anime set hints_from = 900000004 where mal_id = 900000002 $$,
	'42501', null, 'the event manager cannot change the anime a sequel shares'
);
select throws_ok(
	$$ delete from public.pictionary_anime where mal_id = 900000004 $$,
	'42501', null, 'the event manager cannot remove an anime'
);


-- ---------------------------------------------------------------------------------------------------
-- A member and an editor without a rank in Apps: nothing
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('pa_member');
select is(
	(select count(*)::int from public.pictionary_anime),
	0,
	'a member reads no hints'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, wiki) values (900000005, 'member.fandom.com') $$,
	'42501', null, 'a member adds no anime'
);

select pg_temp.sign_in('pa_editor');
select is(
	(select count(*)::int from public.pictionary_anime),
	0,
	'an editor without a rank in Apps reads no hints'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, wiki) values (900000005, 'editor.fandom.com') $$,
	'42501', null, 'an editor without a rank in Apps adds no anime'
);
-- RLS refuses an update without an error: it changes no row, so the value is checked as the owner below.
update public.pictionary_anime set wiki = 'editor.fandom.com' where mal_id = 900000001;
reset role;
select is(
	(select wiki from public.pictionary_anime where mal_id = 900000001),
	'changed.fandom.com',
	'an editor without a rank in Apps changes no anime'
);


-- ---------------------------------------------------------------------------------------------------
-- Read access to Apps: reading, but no saving
-- ---------------------------------------------------------------------------------------------------

update public.module_access set access = 'read' where internal_role = 'editor' and module = 'apps';

select pg_temp.sign_in('pa_editor');
select is(
	(select count(*)::int from public.pictionary_anime where mal_id = 900000001),
	1,
	'an editor with read access to Apps reads the hints'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, wiki, hints) values (900000001, 'reader.fandom.com', null)
	on conflict (mal_id) do update set mal_id = excluded.mal_id, wiki = excluded.wiki, hints = excluded.hints $$,
	'42501', null, 'an editor with read access to Apps cannot save hints'
);
reset role;


-- ---------------------------------------------------------------------------------------------------
-- The rows the migration brought
-- ---------------------------------------------------------------------------------------------------

select is(
	(select count(*)::int from public.pictionary_anime where mal_id < 900000000),
	784,
	'every anime the hints file names is there'
);
select is(
	(select count(*)::int from public.pictionary_anime where hints is not null and mal_id < 900000000),
	661,
	'the 661 anime with hints from the file have them'
);
select is(
	(select count(*)::int from public.pictionary_anime where hints_from is not null and mal_id < 900000000),
	13,
	'the 13 sequels and films that share hints point at them'
);

select * from finish();

rollback;
