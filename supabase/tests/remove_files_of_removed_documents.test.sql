-- pgTAP tests for the documents of a removed convention and their files (migration remove_files_of_removed_documents):
-- removing a convention removes the documents of its editions, a draft one included, and keeps the editions and every
-- other document; list_expired_files() names the files in convention-documents older than a day that no document
-- points at, also those a removed convention or edition left behind. Everything runs in one transaction that is rolled
-- back at the end.

begin;

select plan(7);

-- ---------------------------------------------------------------------------------------------------
-- A member with Cons, cons and their documents, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values ('e2000000-0000-4000-8000-000000000001', 'pgtap-documents-1@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values ('72000000000000001', 'e2000000-0000-4000-8000-000000000001', 'Name Surname', 'rf_cons', 'member');

-- Cons with edit access but not Evenementen: the treasurer role, whose Cons cell is set to edit here. A member reads
-- the published cons only, so the draft edition below is hidden from them.
insert into public.member_internal_roles (member_id, internal_role)
select id, 'treasurer'::public.internal_role from public.members where discord_handle = 'rf_cons';

update public.module_access set access = 'edit' where internal_role = 'treasurer' and module = 'cons';

-- Convention A with a published and a draft edition, convention B with one edition, and a con without a convention.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
select seeded.slug, 'con', seeded.status::public.event_status, seeded.name, now() + seeded.offset_days * interval '1 day',
	now() + seeded.offset_days * interval '1 day' + interval '8 hours', 'Jaarbeurs Utrecht'
from (
	values
		('pgtap-documents-a1', 'published', 'Con A zomer', 30),
		('pgtap-documents-a2', 'concept', 'Con A winter', 200),
		('pgtap-documents-b1', 'published', 'Con B', 60),
		('pgtap-documents-loose', 'published', 'Losse con', 90)
) as seeded (slug, status, name, offset_days);

insert into public.conventions (name, short_name, has_stand, has_events, place)
values
	('Con A pgtap documents', 'CA', true, false, 'Jaarbeurs Utrecht'),
	('Con B pgtap documents', 'CB', false, true, 'World Forum, Den Haag');

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$
	select id from public.events where slug = event_slug;
$$;

update public.con_editions
set convention_id = (select id from public.conventions where name = 'Con A pgtap documents')
where event_id in (pg_temp.event_id('pgtap-documents-a1'), pg_temp.event_id('pgtap-documents-a2'));

update public.con_editions
set convention_id = (select id from public.conventions where name = 'Con B pgtap documents')
where event_id = pg_temp.event_id('pgtap-documents-b1');

insert into public.convention_documents (event_id, name, storage_path, size_bytes)
values
	(pg_temp.event_id('pgtap-documents-a1'), 'Plattegrond.pdf', 'pgtap-documents/a1.pdf', 880000),
	(pg_temp.event_id('pgtap-documents-a2'), 'Contract.pdf', 'pgtap-documents/a2.pdf', 210000),
	(pg_temp.event_id('pgtap-documents-b1'), 'Handleiding.pdf', 'pgtap-documents/b1.pdf', 2400000),
	(pg_temp.event_id('pgtap-documents-loose'), 'Factuur.pdf', 'pgtap-documents/loose.pdf', 96000);

-- The files of the documents and two files without one, all uploaded two days ago but one a moment ago.
insert into storage.objects (bucket_id, name, created_at)
values
	('convention-documents', 'pgtap-documents/a1.pdf', now() - interval '2 days'),
	('convention-documents', 'pgtap-documents/a2.pdf', now() - interval '2 days'),
	('convention-documents', 'pgtap-documents/b1.pdf', now() - interval '2 days'),
	('convention-documents', 'pgtap-documents/loose.pdf', now() - interval '2 days'),
	('convention-documents', 'pgtap-documents/left-behind.pdf', now() - interval '2 days'),
	('convention-documents', 'pgtap-documents/just-uploaded.pdf', now());

-- Signs in as the test person: their user id in the JWT claims (what auth.uid() reads) and the authenticated role.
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

-- Back to the database owner, with no signed-in user.
create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;

-- Runs a delete as whoever is signed in, and says how many rows it changed: RLS hides a row instead of refusing it.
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

-- The files of this test that list_expired_files() names, asked as the database owner.
create function pg_temp.expired_documents()
returns setof text
language sql
as $$
	select path from public.list_expired_files()
	where bucket = 'convention-documents' and path like 'pgtap-documents/%'
	order by path;
$$;


-- ---------------------------------------------------------------------------------------------------
-- The files without a document (1)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$ select * from pg_temp.expired_documents() $$,
	$$ values ('pgtap-documents/left-behind.pdf') $$,
	'the clean-up names a file older than a day that no document points at, not one just uploaded or one with a document'
);


-- ---------------------------------------------------------------------------------------------------
-- Removing a convention (4)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('rf_cons');
select is(
	pg_temp.rows_changed('delete from public.conventions where name = ''Con A pgtap documents'''),
	1,
	'Cons removes a convention'
);

select pg_temp.sign_out();
select results_eq(
	$$ select name from public.convention_documents where storage_path like 'pgtap-documents/%' order by name $$,
	$$ values ('Factuur.pdf'), ('Handleiding.pdf') $$,
	'the documents of its editions go with it, also those of a draft edition the member could not see; the others stay'
);
select results_eq(
	format(
		$$ select count(*)::int, count(convention_id)::int from public.con_editions where event_id in (%s, %s) $$,
		pg_temp.event_id('pgtap-documents-a1'),
		pg_temp.event_id('pgtap-documents-a2')
	),
	$$ values (2, 0) $$,
	'its editions stay under Evenementen, without a convention'
);
select results_eq(
	$$ select * from pg_temp.expired_documents() $$,
	$$ values ('pgtap-documents/a1.pdf'), ('pgtap-documents/a2.pdf'), ('pgtap-documents/left-behind.pdf') $$,
	'the clean-up then names the files those documents left behind'
);


-- ---------------------------------------------------------------------------------------------------
-- Removing an edition (1)
-- ---------------------------------------------------------------------------------------------------

delete from public.events where slug = 'pgtap-documents-b1';
select results_eq(
	$$ select * from pg_temp.expired_documents() $$,
	$$ values ('pgtap-documents/a1.pdf'), ('pgtap-documents/a2.pdf'), ('pgtap-documents/b1.pdf'), ('pgtap-documents/left-behind.pdf') $$,
	'and the file of a document that went with its edition'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call the trigger's function (1)
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select role, has_function_privilege(role, 'private.remove_convention_documents()', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', false), ('service_role', false) $$,
	'nobody calls the function of the trigger itself'
);

select * from finish();

rollback;
