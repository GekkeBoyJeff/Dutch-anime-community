-- pgTAP tests for the banner on a team card (migration add_team_card_banner): the bucket takes only small jpeg, png and
-- webp files; site_roles() gives only the roles that build the site; everyone in the team (a team rank, or the role
-- editor or web developer) uploads into their own folder only, a plain member (also a treasurer) and a visitor upload
-- nothing; a member reads and removes only their own files; a member sets the
-- banner on their own row only, and only to a file in their own folder; team_members() gives the banner only when it is
-- switched on. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(16);

-- Four test people, created as the database owner so RLS does not get in the way here: a stand-staff member, a member
-- who edits the site (in the team without a team rank), a plain member who is treasurer, and a yakuza.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('b0000000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-banner-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, in_server)
values
	('80000000000000001', 'b0000000-0000-4000-8000-000000000001', 'Name Surname', 'bn_staff', 'stand_staff', true),
	('80000000000000002', 'b0000000-0000-4000-8000-000000000002', 'Name Surname', 'bn_editor', 'member', true),
	('80000000000000003', 'b0000000-0000-4000-8000-000000000003', 'Name Surname', 'bn_member', 'member', true),
	('80000000000000004', 'b0000000-0000-4000-8000-000000000004', 'Name Surname', 'bn_yakuza', 'yakuza', true);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor' from public.members where discord_handle = 'bn_editor';

insert into public.member_internal_roles (member_id, internal_role)
select id, 'treasurer' from public.members where discord_handle = 'bn_member';

-- The member ids of the test people, read once as the owner: signed in, RLS shows a member only their own row.
create temporary table banner_people as
select discord_handle, id from public.members where discord_handle like 'bn\_%';

grant select on banner_people to authenticated, anon;

-- The member id of a test person, by their handle.
create function pg_temp.member_id(member_handle text)
returns bigint
language sql
as $$
	select id from banner_people where discord_handle = member_handle;
$$;

-- Signs in as a test person: puts their user id in the JWT claims (what auth.uid() reads) and switches to the
-- authenticated role, as a request from the browser would.
create function pg_temp.sign_in(member_handle text)
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config(
		'request.jwt.claims',
		json_build_object('sub', (select auth_user_id from public.members where discord_handle = member_handle), 'role', 'authenticated')::text,
		true
	);
	set local role authenticated;
end;
$$;

-- Removes a banner file as whoever is signed in, and says how many files went. Supabase refuses deletes from storage
-- tables unless this setting allows them for the test; RLS still decides which rows a member may remove.
create function pg_temp.remove_banner(file_name text)
returns integer
language plpgsql
as $$
declare
	removed integer;
begin
	perform set_config('storage.allow_delete_query', 'true', true);
	delete from storage.objects where bucket_id = 'card-banners' and name = file_name;
	get diagnostics removed = row_count;
	return removed;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- The bucket (1)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'card-banners' $$,
	$$ values (true, 5242880::bigint, array['image/jpeg', 'image/png', 'image/webp']) $$,
	'card-banners is public, up to 5 MB, and takes only jpeg, png and webp'
);


-- ---------------------------------------------------------------------------------------------------
-- The roles that build the site (2)
-- ---------------------------------------------------------------------------------------------------

select is(
	private.site_roles(pg_temp.member_id('bn_editor')),
	'{editor}'::public.internal_role[],
	'site_roles() gives the roles that build the site that a member holds'
);
select is(
	private.site_roles(pg_temp.member_id('bn_member')),
	'{}'::public.internal_role[],
	'site_roles() leaves out every other role, such as treasurer'
);


-- ---------------------------------------------------------------------------------------------------
-- Uploading (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('bn_staff');
select lives_ok(
	format($$ insert into storage.objects (bucket_id, name, owner_id) values ('card-banners', '%s/eerste.webp', auth.uid()::text) $$, pg_temp.member_id('bn_staff')),
	'a team member uploads a banner into their own folder'
);
select throws_ok(
	format($$ insert into storage.objects (bucket_id, name, owner_id) values ('card-banners', '%s/stiekem.webp', auth.uid()::text) $$, pg_temp.member_id('bn_yakuza')),
	'42501', null, 'a team member uploads nothing into someone else''s folder'
);

select pg_temp.sign_in('bn_editor');
select lives_ok(
	format($$ insert into storage.objects (bucket_id, name, owner_id) values ('card-banners', '%s/redactie.webp', auth.uid()::text) $$, pg_temp.member_id('bn_editor')),
	'a member who edits the site is in the team, and uploads a banner too'
);

select pg_temp.sign_in('bn_member');
select throws_ok(
	format($$ insert into storage.objects (bucket_id, name, owner_id) values ('card-banners', '%s/lid.webp', auth.uid()::text) $$, pg_temp.member_id('bn_member')),
	'42501', null, 'a plain member has no team card, also as treasurer, and uploads no banner'
);

reset role;
set local role anon;
select throws_ok(
	$$ insert into storage.objects (bucket_id, name) values ('card-banners', '1/bezoeker.webp') $$,
	'42501', null, 'a visitor uploads nothing'
);


-- ---------------------------------------------------------------------------------------------------
-- Reading and removing (4)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('bn_yakuza');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'card-banners'),
	0,
	'a member does not list someone else''s banners'
);
select is(
	pg_temp.remove_banner(pg_temp.member_id('bn_staff') || '/eerste.webp'),
	0,
	'a member removes nothing from someone else''s folder'
);

select pg_temp.sign_in('bn_staff');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'card-banners'),
	1,
	'a team member lists their own banner'
);
select is(
	pg_temp.remove_banner(pg_temp.member_id('bn_staff') || '/eerste.webp'),
	1,
	'a team member removes their own banner'
);


-- ---------------------------------------------------------------------------------------------------
-- The banner on the row, and on Het team (4)
-- ---------------------------------------------------------------------------------------------------

select lives_ok(
	format($$ update public.members set card_banner_path = '%s/tweede.webp', shows_card_banner = true where auth_user_id = auth.uid() $$, pg_temp.member_id('bn_staff')),
	'a team member sets the banner of their own card'
);
select throws_ok(
	format($$ update public.members set card_banner_path = '%s/stiekem.webp' where auth_user_id = auth.uid() $$, pg_temp.member_id('bn_yakuza')),
	'23514', null, 'the banner can only be a file in the member''s own folder'
);
update public.members set shows_card_banner = true where discord_handle = 'bn_yakuza';
reset role;
select is(
	(select shows_card_banner from public.members where discord_handle = 'bn_yakuza'),
	false,
	'a member does not switch on someone else''s banner'
);

update public.members
set card_banner_path = id::text || '/verborgen.webp', shows_card_banner = false
where discord_handle = 'bn_yakuza';
set local role anon;
select results_eq(
	$$ select handle, banner_path from public.team_members() where handle in ('bn_staff', 'bn_yakuza') order by handle $$,
	format($$ values ('bn_staff'::text, '%s/tweede.webp'::text), ('bn_yakuza'::text, null::text) $$, pg_temp.member_id('bn_staff')),
	'team_members() gives the banner only when it is switched on'
);
reset role;

select * from finish();

rollback;
