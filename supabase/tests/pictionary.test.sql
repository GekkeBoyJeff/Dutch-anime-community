-- pgTAP tests for the hints of Anime Pictionary: who reads and writes them, and the shape of a row and of its one to
-- three hints, whose words are counted with the same cases as countHintWords in
-- src/modules/pictionary/lib/hintShape.test.ts. Also: the limit of 60 characters and six words holds for new saves
-- only, the bucket pictionary-pictures is closed and emptied, and only a signed-in member calls the helpers of the
-- checks.

begin;
\ir test_people.psql

select plan(34);

savepoint shared_setup;

-- ---------------------------------------------------------------------------------------------------
-- Test people, and two rows, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('pa_stand_staff', 'stand_staff');
select pg_temp.make_member('pa_event_manager', 'event_manager');
select pg_temp.make_member('pa_member');
select pg_temp.make_member('pa_editor', internal_role => 'editor');

-- The database already holds the real anime, so the test rows use MAL ids no anime has (900000001 and up).
insert into public.pictionary_anime (mal_id, hints)
values (900000001, '[{"kind": "object", "text": "Een"}, {"kind": "place", "text": "Twee"}, {"kind": "moment", "text": "Drie"}]');

insert into public.pictionary_anime (mal_id, hints_from)
values (900000002, 900000001);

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

rollback to savepoint shared_setup;

insert into storage.objects (bucket_id, name)
values ('pictionary-pictures', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp');


-- ---------------------------------------------------------------------------------------------------
-- The length of a text, for new saves only (2)
-- ---------------------------------------------------------------------------------------------------

select ok(
	private.are_pictionary_hints_valid(jsonb_build_array(jsonb_build_object(
		'kind', 'object',
		'text', 'Een tekst van veel meer dan zes woorden en ook langer dan zestig tekens'
	))),
	'the shape check takes a text of any length, so a long text stored before passes it'
);
select is(
	(
		select convalidated
		from pg_constraint
		where conrelid = 'public.pictionary_anime'::regclass and conname = 'pictionary_anime_hint_texts_short'
	),
	false,
	'the check on 60 characters and six words is not validated, so a longer text stays until its anime is saved again'
);


-- ---------------------------------------------------------------------------------------------------
-- What is gone (2)
-- ---------------------------------------------------------------------------------------------------

select is_empty(
	$$
		select policyname
		from pg_policies
		where schemaname = 'storage'
			and tablename = 'objects'
			and (coalesce(qual, '') like '%pictionary-pictures%' or coalesce(with_check, '') like '%pictionary-pictures%')
	$$,
	'no policy lets anyone upload, list or remove a file in pictionary-pictures'
);
select hasnt_function('private', 'is_pictionary_picture_used', 'the helper of the removing policy is gone');


-- ---------------------------------------------------------------------------------------------------
-- The files left in the bucket (1)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select bucket, path from public.list_expired_files() where bucket = 'pictionary-pictures' $$,
	$$ values ('pictionary-pictures'::text, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp'::text) $$,
	'list_expired_files names every file left in pictionary-pictures'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call the helpers (1)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select role, has_function_privilege(role, 'private.are_pictionary_hints_valid(jsonb)', 'execute'),
			has_function_privilege(role, 'private.are_pictionary_hint_texts_short(jsonb)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false)$$,
	'only a signed-in member calls the helpers, which the checks on a save run as that member'
);

select * from finish();

rollback;
