-- pgTAP tests for Anime Pictionary's own pictures (migration add_pictionary_pictures): the bucket is public, small and
-- without svg; stand-staff and an event manager upload a picture; a member, someone with only an internal role (editor)
-- and a visitor upload nothing; nobody removes or replaces one.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(8);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9300000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-pictionary-pictures-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7930000000000000' || person.number,
	('e9300000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'pp_stand_staff', 'stand_staff'),
		(2, 'pp_event_manager', 'event_manager'),
		(3, 'pp_member', 'member'),
		(4, 'pp_editor', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor' from public.members where discord_handle = 'pp_editor';

-- Removes a picture as whoever is signed in, and says how many files went. Supabase refuses deletes from storage tables
-- unless this setting allows them for the test; RLS still decides which rows someone may remove.
create function pg_temp.remove_picture(file_name text)
returns integer
language plpgsql
as $$
declare
	removed integer;
begin
	perform set_config('storage.allow_delete_query', 'true', true);
	delete from storage.objects where bucket_id = 'pictionary-pictures' and name = file_name;
	get diagnostics removed = row_count;
	return removed;
end;
$$;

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
-- The bucket
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'pictionary-pictures' $$,
	$$ values (true, 1048576::bigint, array['image/jpeg', 'image/png', 'image/webp']) $$,
	'the bucket is public, takes at most 1 MB and no svg'
);


-- ---------------------------------------------------------------------------------------------------
-- Who uploads
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('pp_stand_staff');
select lives_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('pictionary-pictures', 'staff.webp', auth.uid()::text) $$,
	'stand-staff uploads a picture'
);

select pg_temp.sign_in('pp_event_manager');
select lives_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('pictionary-pictures', 'manager.webp', auth.uid()::text) $$,
	'an event manager uploads a picture'
);

select pg_temp.sign_in('pp_member');
select throws_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('pictionary-pictures', 'member.webp', auth.uid()::text) $$,
	'42501', null, 'a member uploads nothing'
);

select pg_temp.sign_in('pp_editor');
select throws_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('pictionary-pictures', 'editor.webp', auth.uid()::text) $$,
	'42501', null, 'someone with only an internal role uploads nothing'
);

reset role;
set local role anon;
select throws_ok(
	$$ insert into storage.objects (bucket_id, name) values ('pictionary-pictures', 'visitor.webp') $$,
	'42501', null, 'a visitor uploads nothing'
);


-- ---------------------------------------------------------------------------------------------------
-- Nobody removes or replaces a picture
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('pp_stand_staff');
select is(
	pg_temp.remove_picture('staff.webp'),
	0,
	'stand-staff removes no picture, not even their own'
);
update storage.objects set name = 'other.webp' where bucket_id = 'pictionary-pictures';
reset role;

select is(
	(select count(*)::int from storage.objects where bucket_id = 'pictionary-pictures' and name = 'other.webp'),
	0,
	'stand-staff renames no picture'
);

select * from finish();

rollback;
