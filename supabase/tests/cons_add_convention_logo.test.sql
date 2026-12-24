-- pgTAP tests for the logo of a convention (migration add_convention_logo): a new convention has none, Cons makes one
-- with a logo and fills it in later, read access does not, an empty path is refused, the bucket is public and takes only
-- pictures, and only Cons with edit access uploads, lists and removes the files. Everything runs in one transaction that
-- is rolled back at the end.

begin;

select plan(14);

-- ---------------------------------------------------------------------------------------------------
-- Test people and a convention, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('da000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-logo-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('67000000000000001', 'da000000-0000-4000-8000-000000000001', 'Logo Cons', 'logo_cons', 'event_manager'),
	('67000000000000002', 'da000000-0000-4000-8000-000000000002', 'Logo Member', 'logo_member', 'member'),
	('67000000000000003', 'da000000-0000-4000-8000-000000000003', 'Logo Reader', 'logo_reader', 'member');

-- The reader gets read access to Cons through the treasurer role, whose Cons cell is set to read here.
insert into public.member_internal_roles (member_id, internal_role)
select id, 'treasurer' from public.members where discord_handle = 'logo_reader';

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Con logo pgtap', 'CL', true, false, 'Breda');

-- Signs in as a test person: their user id in the JWT claims (what auth.uid() reads) and the authenticated role.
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
	-- Storage refuses a direct delete unless this is on, as its API turns it on for a removal.
	perform set_config('storage.allow_delete_query', 'true', true);
	set local role authenticated;
end;
$$;

-- Runs a statement and returns how many rows it touched: RLS leaves out rows without an error.
create function pg_temp.rows_changed(statement text)
returns integer
language plpgsql
as $$
declare
	touched integer;
begin
	execute statement;
	get diagnostics touched = row_count;
	return touched;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- The column
-- ---------------------------------------------------------------------------------------------------

select is(
	(select logo_path from public.conventions where name = 'Con logo pgtap'),
	null,
	'A new convention has no logo'
);

select throws_ok(
	$$ update public.conventions set logo_path = '' where name = 'Con logo pgtap' $$,
	'23514',
	null,
	'An empty path is refused'
);

select pg_temp.sign_in('logo_cons');

select is(
	pg_temp.rows_changed($$ update public.conventions set logo_path = 'logo.webp' where name = 'Con logo pgtap' $$),
	1,
	'Cons fills in the logo'
);

select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place, logo_path) values ('Con logo new pgtap', 'CN', true, false, 'Breda', 'new.webp') $$,
	'Cons makes a convention with a logo'
);

select pg_temp.sign_in('logo_reader');

select is(
	(select logo_path from public.conventions where name = 'Con logo pgtap'),
	'logo.webp',
	'Read access to Cons shows the logo'
);

select is(
	pg_temp.rows_changed($$ update public.conventions set logo_path = null where name = 'Con logo pgtap' $$),
	0,
	'Read access to Cons does not change the logo'
);

-- ---------------------------------------------------------------------------------------------------
-- The files
-- ---------------------------------------------------------------------------------------------------

reset role;

select is(
	(select public from storage.buckets where id = 'convention-logos'),
	true,
	'The bucket is public'
);

select is(
	(select allowed_mime_types from storage.buckets where id = 'convention-logos'),
	array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
	'The bucket takes only pictures'
);

select pg_temp.sign_in('logo_cons');

select lives_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('convention-logos', 'pgtap-logo.webp', auth.uid()::text) $$,
	'Cons uploads a logo'
);

select is(
	(select count(*)::integer from storage.objects where bucket_id = 'convention-logos' and name = 'pgtap-logo.webp'),
	1,
	'Cons reads the file back'
);

select pg_temp.sign_in('logo_reader');

select is(
	(select count(*)::integer from storage.objects where bucket_id = 'convention-logos'),
	0,
	'Read access to Cons does not list the files'
);

select throws_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('convention-logos', 'pgtap-other.webp', auth.uid()::text) $$,
	'42501',
	null,
	'Read access to Cons does not upload a logo'
);

select pg_temp.sign_in('logo_member');

select is(
	pg_temp.rows_changed($$ delete from storage.objects where bucket_id = 'convention-logos' $$),
	0,
	'A member without Cons removes nothing'
);

select pg_temp.sign_in('logo_cons');

select is(
	pg_temp.rows_changed($$ delete from storage.objects where bucket_id = 'convention-logos' and name = 'pgtap-logo.webp' $$),
	1,
	'Cons removes a logo'
);

select * from finish();

rollback;
