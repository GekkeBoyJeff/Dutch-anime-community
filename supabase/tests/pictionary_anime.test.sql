-- pgTAP tests for Anime Pictionary's hints (migrations create_pictionary_anime and turn_pictionary_hints_into_text): RLS
-- is on; stand-staff and an event manager read the hints, add an anime and change one with the upsert the game sends; a
-- member and someone with only an internal role (editor) read nothing and write nothing, and with read access to Apps
-- that editor reads but saves nothing; nobody removes a row or changes the anime a sequel shares. An anime has one to
-- three hints, each a known kind and a text with something in it, and a new save keeps every text to at most 60
-- characters and six words; the words are counted with the same cases as countHintWords in
-- src/modules/pictionary/lib/hintShape.test.ts.
-- Everything runs in one transaction that is rolled back at the end. The migrations' own rows are already there, so the
-- test rows use MAL ids no anime has (900000001 and up).

begin;

select plan(28);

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

insert into public.pictionary_anime (mal_id, hints)
values (900000001, '[{"kind": "object", "text": "Een"}, {"kind": "place", "text": "Twee"}, {"kind": "moment", "text": "Drie"}]');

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

-- Saves these hints for a new anime as the database owner, so only the checks decide.
create function pg_temp.save_hints(hints_text text)
returns void
language sql
as $$
	insert into public.pictionary_anime (mal_id, hints)
	values ((select coalesce(max(mal_id), 900000100) + 1 from public.pictionary_anime where mal_id > 900000100), hints_text::jsonb);
$$;


-- ---------------------------------------------------------------------------------------------------
-- RLS and the shape of a row (10)
-- ---------------------------------------------------------------------------------------------------

select ok(
	(select relrowsecurity from pg_class where oid = 'public.pictionary_anime'::regclass),
	'RLS is on for pictionary_anime'
);
select hasnt_column('public', 'pictionary_anime', 'wiki', 'a row holds no Fandom wiki any more');
select lives_ok(
	$$ select pg_temp.save_hints('[{"kind": "character", "text": "Anya met haar pinda’s"}]') $$,
	'an anime with one hint is kept while it is being made'
);
select lives_ok(
	$$ select pg_temp.save_hints('[{"kind": "creature", "text": "Een"}, {"kind": "power", "text": "Twee"}, {"kind": "object", "text": "Drie"}]') $$,
	'an anime with three hints of known kinds is kept'
);
select throws_ok(
	$$ select pg_temp.save_hints('[]') $$,
	'23514', null, 'an anime with no hints in its list is refused'
);
select throws_ok(
	$$ select pg_temp.save_hints('[{"kind": "object", "text": "Een"}, {"kind": "object", "text": "Twee"}, {"kind": "object", "text": "Drie"}, {"kind": "object", "text": "Vier"}]') $$,
	'23514', null, 'an anime with four hints is refused'
);
select throws_ok(
	$$ select pg_temp.save_hints('[{"text": "Een duivelsvrucht", "search": "A devil fruit"}]') $$,
	'23514', null, 'a hint in the old shape, with search words and no kind, is refused'
);
select throws_ok(
	$$ select pg_temp.save_hints('[{"kind": "object", "text": "Een duivelsvrucht", "picture": "https://example.com/a.webp"}]') $$,
	'23514', null, 'a hint with a picture is refused'
);
select throws_ok(
	$$ select pg_temp.save_hints('[{"kind": "weapon", "text": "Een zwaard"}]') $$,
	'23514', null, 'a hint of an unknown kind is refused'
);
select throws_ok(
	$$ select pg_temp.save_hints('[{"kind": "object", "text": "   "}]') $$,
	'23514', null, 'a hint without words is refused'
);


-- ---------------------------------------------------------------------------------------------------
-- Short enough for a new save: at most 60 characters and six words (5)
-- ---------------------------------------------------------------------------------------------------

select lives_ok(
	$$ select pg_temp.save_hints('[{"kind": "object", "text": "' || repeat('a', 60) || '"}]') $$,
	'a text of 60 characters is kept'
);
select throws_ok(
	$$ select pg_temp.save_hints('[{"kind": "object", "text": "' || repeat('a', 61) || '"}]') $$,
	'23514', null, 'a text of 61 characters is refused'
);

-- The cases of countHintWords in hintShape.test.ts: a text, and whether it has at most six words.
select results_eq(
	$$
		select private.are_pictionary_hint_texts_short(jsonb_build_array(jsonb_build_object('kind', 'object', 'text', example.text)))
		from (
			values
				(1, 'Anya met haar pinda’s'),
				(2, 'Een twee drie vier vijf zes'),
				(3, 'Een twee drie vier vijf zes zeven'),
				(4, '  Een   twee  '),
				(5, E'Een\ttwee\ndrie'),
				(6, 'Het 3D-manoeuvreertuig van Eren'),
				(7, 'Een - twee - drie - vier')
		) as example (place, text)
		order by example.place
	$$,
	$$ values (true), (true), (false), (true), (true), (true), (false) $$,
	'a text has at most six words, counted between spaces, tabs and line breaks'
);
select throws_ok(
	$$ select pg_temp.save_hints('[{"kind": "moment", "text": "Een twee drie vier vijf zes zeven"}]') $$,
	'23514', null, 'a new hint of seven words is refused'
);
select throws_ok(
	$$ update public.pictionary_anime
	set hints = '[{"kind": "object", "text": "Een twee drie vier vijf zes zeven"}, {"kind": "place", "text": "Twee"}, {"kind": "moment", "text": "Drie"}]'
	where mal_id = 900000001 $$,
	'23514', null, 'a change that makes a hint seven words long is refused'
);


-- ---------------------------------------------------------------------------------------------------
-- Stand-staff and the event manager: read, add, change (6)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('pa_stand_staff');
select is(
	(select hints -> 0 ->> 'text' from public.pictionary_anime where mal_id = 900000001),
	'Een',
	'stand-staff reads the hints'
);
select lives_ok(
	$$ insert into public.pictionary_anime (mal_id, hints)
	values (900000004, '[{"kind": "character", "text": "Eren"}, {"kind": "object", "text": "Twee"}]')
	on conflict (mal_id) do update set mal_id = excluded.mal_id, hints = excluded.hints $$,
	'stand-staff adds an anime with the upsert the game sends'
);

select pg_temp.sign_in('pa_event_manager');
select lives_ok(
	$$ insert into public.pictionary_anime (mal_id, hints)
	values (900000001, '[{"kind": "place", "text": "Vier"}, {"kind": "place", "text": "Twee"}, {"kind": "moment", "text": "Drie"}]')
	on conflict (mal_id) do update set mal_id = excluded.mal_id, hints = excluded.hints $$,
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
-- A member and an editor without a rank in Apps: nothing (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('pa_member');
select is(
	(select count(*)::int from public.pictionary_anime),
	0,
	'a member reads no hints'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, hints) values (900000005, '[{"kind": "object", "text": "Een"}]') $$,
	'42501', null, 'a member adds no anime'
);

select pg_temp.sign_in('pa_editor');
select is(
	(select count(*)::int from public.pictionary_anime),
	0,
	'an editor without a rank in Apps reads no hints'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, hints) values (900000005, '[{"kind": "object", "text": "Een"}]') $$,
	'42501', null, 'an editor without a rank in Apps adds no anime'
);
-- RLS refuses an update without an error: it changes no row, so the value is checked as the owner below.
update public.pictionary_anime set hints = '[{"kind": "object", "text": "Van de editor"}]' where mal_id = 900000001;
reset role;
select is(
	(select hints -> 0 ->> 'text' from public.pictionary_anime where mal_id = 900000001),
	'Vier',
	'an editor without a rank in Apps changes no anime'
);


-- ---------------------------------------------------------------------------------------------------
-- Read access to Apps: reading, but no saving (2)
-- ---------------------------------------------------------------------------------------------------

update public.module_access set access = 'read' where internal_role = 'editor' and module = 'apps';

select pg_temp.sign_in('pa_editor');
select is(
	(select count(*)::int from public.pictionary_anime where mal_id = 900000001),
	1,
	'an editor with read access to Apps reads the hints'
);
select throws_ok(
	$$ insert into public.pictionary_anime (mal_id, hints) values (900000001, '[{"kind": "object", "text": "Een"}]')
	on conflict (mal_id) do update set mal_id = excluded.mal_id, hints = excluded.hints $$,
	'42501', null, 'an editor with read access to Apps cannot save hints'
);
reset role;

select * from finish();

rollback;
