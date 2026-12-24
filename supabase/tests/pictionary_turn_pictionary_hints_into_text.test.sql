-- pgTAP tests for Anime Pictionary's hints as text (migration turn_pictionary_hints_into_text), beside what
-- pictionary_anime tests of a row: the shape check leaves the length of a text alone, and the check on 60 characters
-- and six words holds for new saves only, so a longer text written before stays and cannot stop the migration; no
-- policy lets anyone at the bucket pictionary-pictures any more and the helper of the last one is gone;
-- list_expired_files() names a file left in that bucket, so remove-expired-files empties it; and only a signed-in member
-- calls the two checks' helpers, which a save runs as that member. Everything runs in one transaction that is rolled
-- back at the end.

begin;

select plan(6);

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
