-- pgTAP tests for the team card without a banner (migration remove_card_banners): the two columns of the banner and the
-- banner's column of team_members() are gone, no policy lets anyone at the bucket card-banners any more, and
-- list_expired_files() names a file left in that bucket, also in the folder of a member who still has a site account,
-- so remove-expired-files empties it. Everything runs in one transaction that is rolled back at the end.

begin;
\ir test_people.psql

select plan(5);

-- A member in the team who still has a site account, and a banner file left in their folder.
select pg_temp.make_member('nb_staff', 'stand_staff');
update public.members set in_server = true where discord_handle = 'nb_staff';

insert into storage.objects (bucket_id, name)
select 'card-banners', id::text || '/banner.webp' from public.members where discord_handle = 'nb_staff';


-- ---------------------------------------------------------------------------------------------------
-- What is gone (4)
-- ---------------------------------------------------------------------------------------------------

select hasnt_column('public', 'members', 'card_banner_path', 'a member row holds no banner');
select hasnt_column('public', 'members', 'shows_card_banner', 'nor whether their card shows one');
select ok(
	(select not ('banner_path' = any(proargnames)) from pg_proc where oid = 'public.team_members()'::regprocedure),
	'team_members gives no banner'
);
select is_empty(
	$$
		select policyname
		from pg_policies
		where schemaname = 'storage'
			and tablename = 'objects'
			and (coalesce(qual, '') like '%card-banners%' or coalesce(with_check, '') like '%card-banners%')
	$$,
	'no policy lets anyone upload, list or remove a file in card-banners'
);


-- ---------------------------------------------------------------------------------------------------
-- The files left in the bucket (1)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select bucket, path from public.list_expired_files() where bucket = 'card-banners' $$,
	$$ select 'card-banners'::text, id::text || '/banner.webp' from public.members where discord_handle = 'nb_staff' $$,
	'list_expired_files names every file left in card-banners, also of a member with a site account'
);

select * from finish();

rollback;
