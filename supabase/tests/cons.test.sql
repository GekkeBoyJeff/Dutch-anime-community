-- pgTAP tests for the module Cons (migrations add_cons_module and create_cons): who has Cons, who reads and changes the
-- conventions, their contacts, what was agreed, Praktisch and the documents with their files, who links an edition to
-- its convention, what removing a convention takes with it and what stays, and who may call the helpers. Everything
-- runs in one transaction that is rolled back at the end.

begin;

select plan(62);

-- ---------------------------------------------------------------------------------------------------
-- Test people, cons and conventions, created as the database owner so RLS does not get in the way here
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e1000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-cons-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 7) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7100000000000000' || person.number,
	('e1000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'cs_manager', 'event_manager'),
		(2, 'cs_yakuza', 'yakuza'),
		(3, 'cs_staff_a', 'stand_staff'),
		(4, 'cs_staff_b', 'stand_staff'),
		(5, 'cs_member', 'member'),
		(6, 'cs_editor', 'member'),
		(7, 'cs_reader', 'member')
) as person (number, handle, rank);

-- The editor role gives Cons; the reader gets read access through the treasurer role, whose Cons cell is set to read
-- here, to try what read access allows.
insert into public.member_internal_roles (member_id, internal_role)
select member.id, given.internal_role::public.internal_role
from (values ('cs_editor', 'editor'), ('cs_reader', 'treasurer')) as given (handle, internal_role)
join public.members as member on member.discord_handle = given.handle;

update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

-- Four cons: two editions of convention A, one of convention B, and one without a convention.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
select seeded.slug, 'con', 'published', seeded.name, now() + seeded.offset_days * interval '1 day',
	now() + seeded.offset_days * interval '1 day' + interval '8 hours', 'Jaarbeurs Utrecht'
from (
	values
		('pgtap-cons-a1', 'Con A zomer', 30),
		('pgtap-cons-a2', 'Con A winter', 200),
		('pgtap-cons-b1', 'Con B', 60),
		('pgtap-cons-loose', 'Losse con', 90)
) as seeded (slug, name, offset_days);

insert into public.conventions (name, short_name, kind, place, contact_member_id)
values
	('Con A pgtap', 'CA', 'sales', 'Jaarbeurs Utrecht', (select id from public.members where discord_handle = 'cs_manager')),
	('Con B pgtap', 'CB', 'events', 'World Forum, Den Haag', null);

create function pg_temp.event_id(event_slug text)
returns bigint
language sql
as $$
	select id from public.events where slug = event_slug;
$$;

-- Read as the owner, so a test can name a convention or a member the signed-in person may not see.
create function pg_temp.convention_id(convention_name text)
returns bigint
language sql
security definer
as $$
	select id from public.conventions where name = convention_name;
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

update public.con_editions set convention_id = pg_temp.convention_id('Con A pgtap')
where event_id in (pg_temp.event_id('pgtap-cons-a1'), pg_temp.event_id('pgtap-cons-a2'));

update public.con_editions set convention_id = pg_temp.convention_id('Con B pgtap')
where event_id = pg_temp.event_id('pgtap-cons-b1');

insert into public.staff (event_id, member_id)
values
	(pg_temp.event_id('pgtap-cons-a1'), pg_temp.member_id('cs_staff_a')),
	(pg_temp.event_id('pgtap-cons-b1'), pg_temp.member_id('cs_staff_b'));

insert into public.convention_contacts (convention_id, name, role, organisation, email)
values (pg_temp.convention_id('Con A pgtap'), 'Name Surname', 'Standhouders', 'Jaarbeurs', 'events@example.com');

insert into public.convention_agreements (convention_id, text)
values (pg_temp.convention_id('Con A pgtap'), 'Stand aangemeld; halve prijs blijft.');

insert into public.convention_practical_parts (convention_id, position, title, facts, is_for_staff)
values
	(pg_temp.convention_id('Con A pgtap'), 1, 'Parkeren en ov', '[{"label": "Auto", "value": "P1"}]', true),
	(pg_temp.convention_id('Con A pgtap'), 2, 'Afspraken', '[{"label": "Stand", "value": "Halve prijs"}]', false);

-- Documents of convention A: one for the staff of the first edition, one only for Cons, one for the staff of the
-- second edition; each with its file in the folder of its edition.
insert into public.convention_documents (event_id, name, storage_path, size_bytes, is_for_staff)
values
	(pg_temp.event_id('pgtap-cons-a1'), 'Plattegrond.pdf', pg_temp.event_id('pgtap-cons-a1') || '/plan.pdf', 880000, true),
	(pg_temp.event_id('pgtap-cons-a1'), 'Contract.pdf', pg_temp.event_id('pgtap-cons-a1') || '/contract.pdf', 210000, false),
	(pg_temp.event_id('pgtap-cons-a2'), 'Handleiding.pdf', pg_temp.event_id('pgtap-cons-a2') || '/manual.pdf', 2400000, true);

insert into storage.objects (bucket_id, name)
select 'convention-documents', storage_path from public.convention_documents;

-- Supabase refuses deletes from storage tables unless this setting allows them for the test; RLS still decides which
-- rows someone may remove.
select set_config('storage.allow_delete_query', 'true', true);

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

-- Runs an update or delete as whoever is signed in, and says how many rows it changed: RLS hides a row instead of
-- refusing it.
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
-- Who has Cons
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select coalesce(rank::text, internal_role::text), access::text
		from public.module_access
		where module = 'cons' and internal_role is distinct from 'treasurer'
		order by id
	$$,
	$$
		values
			('member', 'none'), ('stand_staff', 'none'), ('event_manager', 'edit'), ('trial_yakuza', 'none'),
			('yakuza', 'none'), ('head_yakuza', 'edit'), ('oyabun', 'edit'), ('editor', 'edit'), ('web_developer', 'none')
	$$,
	'the event manager, the head yakuza, the oyabun and the editor role have Cons; the rest has none'
);


-- ---------------------------------------------------------------------------------------------------
-- Conventions
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_manager');
select is((select count(*)::int from public.conventions), 2, 'Cons reads every convention');

select pg_temp.sign_in('cs_reader');
select is((select count(*)::int from public.conventions), 2, 'read access to Cons reads every convention too');

select pg_temp.sign_in('cs_yakuza');
select is((select count(*)::int from public.conventions), 2, 'the event team reads the conventions, to pick one for a con');

select pg_temp.sign_in('cs_staff_a');
select results_eq(
	$$ select name from public.conventions $$,
	$$ values ('Con A pgtap') $$,
	'the staff of an edition reads its own convention and no other'
);

select pg_temp.sign_in('cs_member');
select is((select count(*)::int from public.conventions), 0, 'a member reads no conventions');

select pg_temp.sign_in('cs_manager');
select lives_ok(
	$$ insert into public.conventions (name, short_name, kind, place) values ('Con C pgtap', 'CC', 'cosplay', 'Keukenhof, Lisse') $$,
	'Cons makes a convention'
);
select is(
	(select contact_member_id from public.conventions where name = 'Con C pgtap'),
	pg_temp.member_id('cs_manager'),
	'whoever makes it keeps the contact'
);
select throws_ok(
	$$ insert into public.conventions (name, short_name, kind, place) values ('con c PGTAP', 'CC', 'cosplay', 'Keukenhof, Lisse') $$,
	'23505',
	null,
	'a name is taken whatever its capitals'
);
select throws_ok(
	$$ update public.conventions set mail_addresses = '{jaarbeurs.nl}' where name = 'Con C pgtap' $$,
	'23514',
	null,
	'a mail address is an address or a whole domain with an @'
);
select lives_ok(
	$$ update public.conventions set mail_addresses = '{@jaarbeurs.nl,pers@example.com}' where name = 'Con C pgtap' $$,
	'Cons changes a convention, with a domain and an address for its mail'
);

select pg_temp.sign_in('cs_reader');
select throws_ok(
	$$ insert into public.conventions (name, short_name, kind, place) values ('Con D pgtap', 'CD', 'sales', 'Ahoy') $$,
	'42501',
	null,
	'read access to Cons makes no convention'
);

select pg_temp.sign_in('cs_yakuza');
select throws_ok(
	$$ insert into public.conventions (name, short_name, kind, place) values ('Con D pgtap', 'CD', 'sales', 'Ahoy') $$,
	'42501',
	null,
	'the event team without Cons makes no convention'
);
select is(
	pg_temp.rows_changed('update public.conventions set place = ''Ahoy'''),
	0,
	'nor changes one'
);


-- ---------------------------------------------------------------------------------------------------
-- Linking an edition to its convention
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_staff_a');
select is(
	pg_temp.rows_changed(format(
		'update public.con_editions set convention_id = %s where event_id = %s',
		pg_temp.convention_id('Con A pgtap'),
		pg_temp.event_id('pgtap-cons-loose')
	)),
	0,
	'the staff does not link a con to a convention'
);

select pg_temp.sign_in('cs_yakuza');
select is(
	pg_temp.rows_changed(format(
		'update public.con_editions set convention_id = %s where event_id = %s',
		pg_temp.convention_id('Con C pgtap'),
		pg_temp.event_id('pgtap-cons-loose')
	)),
	1,
	'the event team links a con to its convention'
);


-- ---------------------------------------------------------------------------------------------------
-- Contacts
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_reader');
select is((select count(*)::int from public.convention_contacts), 1, 'Cons reads the contacts');

select pg_temp.sign_in('cs_yakuza');
select is((select count(*)::int from public.convention_contacts), 0, 'the event team without Cons reads no contacts');

select pg_temp.sign_in('cs_staff_a');
select is((select count(*)::int from public.convention_contacts), 0, 'nor does the staff');

select pg_temp.sign_in('cs_manager');
select lives_ok(
	format(
		'insert into public.convention_contacts (convention_id, member_id, role) values (%s, %s, ''Panels en facturen'')',
		pg_temp.convention_id('Con A pgtap'),
		pg_temp.member_id('cs_editor')
	),
	'Cons adds a member of DAC with what they do for the con'
);
select throws_ok(
	format(
		'insert into public.convention_contacts (convention_id, member_id, role, email) values (%s, %s, ''Pers'', ''pers@example.com'')',
		pg_temp.convention_id('Con B pgtap'),
		pg_temp.member_id('cs_editor')
	),
	'23514',
	null,
	'a member of DAC has no e-mail of their own here'
);
select is(
	pg_temp.rows_changed('update public.convention_contacts set note = ''Belt liever'' where name = ''Name Surname'''),
	1,
	'Cons changes a contact'
);

select pg_temp.sign_in('cs_reader');
select throws_ok(
	format(
		'insert into public.convention_contacts (convention_id, name, role) values (%s, ''Name Surname'', ''Pers'')',
		pg_temp.convention_id('Con A pgtap')
	),
	'42501',
	null,
	'read access to Cons adds no contact'
);
select is(
	pg_temp.rows_changed('delete from public.convention_contacts'),
	0,
	'nor removes one'
);

select pg_temp.sign_in('cs_manager');
select is(
	pg_temp.rows_changed('delete from public.convention_contacts where member_id is not null'),
	1,
	'Cons removes a contact'
);


-- ---------------------------------------------------------------------------------------------------
-- What was agreed
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_manager');
select lives_ok(
	format(
		'insert into public.convention_agreements (convention_id, text) values (%s, ''Stroom bestellen kan tot 16 december.'')',
		pg_temp.convention_id('Con A pgtap')
	),
	'Cons writes down what was agreed'
);
select is(
	(select written_by from public.convention_agreements where text like 'Stroom%'),
	pg_temp.member_id('cs_manager'),
	'under the name of whoever wrote it'
);
select throws_ok(
	$$ update public.convention_agreements set text = 'Anders' $$,
	'42501',
	null,
	'what was agreed is not changed afterwards'
);

select pg_temp.sign_in('cs_reader');
select is((select count(*)::int from public.convention_agreements), 2, 'Cons reads what was agreed');
select throws_ok(
	format(
		'insert into public.convention_agreements (convention_id, text) values (%s, ''Nog iets'')',
		pg_temp.convention_id('Con A pgtap')
	),
	'42501',
	null,
	'read access to Cons writes nothing down'
);

select pg_temp.sign_in('cs_staff_a');
select is((select count(*)::int from public.convention_agreements), 0, 'the staff reads nothing of what was agreed');


-- ---------------------------------------------------------------------------------------------------
-- Praktisch
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_reader');
select is((select count(*)::int from public.convention_practical_parts), 2, 'Cons reads every part of Praktisch');

select pg_temp.sign_in('cs_staff_a');
select results_eq(
	$$ select title from public.convention_practical_parts $$,
	$$ values ('Parkeren en ov') $$,
	'the staff of an edition reads the parts of its convention marked for the staff'
);

select pg_temp.sign_in('cs_staff_b');
select is((select count(*)::int from public.convention_practical_parts), 0, 'and nothing of another convention');

select pg_temp.sign_in('cs_yakuza');
select results_eq(
	$$ select title from public.convention_practical_parts $$,
	$$ values ('Parkeren en ov') $$,
	'the event team without Cons reads the parts marked for the staff'
);
select throws_ok(
	format(
		'insert into public.convention_practical_parts (convention_id, title) values (%s, ''De stand'')',
		pg_temp.convention_id('Con A pgtap')
	),
	'42501',
	null,
	'but adds no part'
);

select pg_temp.sign_in('cs_member');
select is((select count(*)::int from public.convention_practical_parts), 0, 'a member reads no part');

select pg_temp.sign_in('cs_editor');
select is(
	pg_temp.rows_changed('update public.convention_practical_parts set is_for_staff = true where title = ''Afspraken'''),
	1,
	'Cons changes a part'
);
select is(
	(select updated_by from public.convention_practical_parts where title = 'Afspraken'),
	pg_temp.member_id('cs_editor'),
	'and the part says who changed it last'
);
select lives_ok(
	format(
		'insert into public.convention_practical_parts (convention_id, position, title, facts) values (%s, 3, ''De stand'', ''[{"label": "Maat", "value": "3 bij 3 meter"}]'')',
		pg_temp.convention_id('Con A pgtap')
	),
	'Cons adds a part'
);
select is(
	pg_temp.rows_changed('delete from public.convention_practical_parts where title = ''De stand'''),
	1,
	'and removes one'
);


-- ---------------------------------------------------------------------------------------------------
-- Documents
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_reader');
select is((select count(*)::int from public.convention_documents), 3, 'Cons reads every document');

select pg_temp.sign_in('cs_staff_a');
select results_eq(
	$$ select name from public.convention_documents $$,
	$$ values ('Plattegrond.pdf') $$,
	'the staff reads the documents of their own edition marked for the staff, not those of another edition'
);

select pg_temp.sign_in('cs_yakuza');
select results_eq(
	$$ select name from public.convention_documents order by name $$,
	$$ values ('Handleiding.pdf'), ('Plattegrond.pdf') $$,
	'the event team without Cons reads every document marked for the staff'
);

select pg_temp.sign_in('cs_member');
select is((select count(*)::int from public.convention_documents), 0, 'a member reads no documents');

select pg_temp.sign_in('cs_manager');
select lives_ok(
	format(
		'insert into public.convention_documents (event_id, name, storage_path, size_bytes) values (%s, ''Factuur.pdf'', ''%s/invoice.pdf'', 96000)',
		pg_temp.event_id('pgtap-cons-a1'),
		pg_temp.event_id('pgtap-cons-a1')
	),
	'Cons adds a document to an edition'
);
select is(
	pg_temp.rows_changed(format(
		'update public.convention_documents set event_id = %s, name = ''Factuur 2026.pdf'' where name = ''Factuur.pdf''',
		pg_temp.event_id('pgtap-cons-a2')
	)),
	1,
	'moves it to another edition, and renames it'
);
select is(
	pg_temp.rows_changed('delete from public.convention_documents where name = ''Contract.pdf'''),
	1,
	'and removes a document'
);

select pg_temp.sign_in('cs_yakuza');
select throws_ok(
	format(
		'insert into public.convention_documents (event_id, name, storage_path, size_bytes) values (%s, ''Lijst.pdf'', ''%s/list.pdf'', 1000)',
		pg_temp.event_id('pgtap-cons-a1'),
		pg_temp.event_id('pgtap-cons-a1')
	),
	'42501',
	null,
	'the event team without Cons adds no document'
);
select is(
	pg_temp.rows_changed('delete from public.convention_documents'),
	0,
	'nor removes one'
);


-- ---------------------------------------------------------------------------------------------------
-- The files of the documents
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_manager');
select lives_ok(
	format(
		'insert into storage.objects (bucket_id, name, owner_id) values (''convention-documents'', ''%s/invoice.pdf'', auth.uid()::text)',
		pg_temp.event_id('pgtap-cons-a1')
	),
	'Cons uploads a file'
);

select pg_temp.sign_in('cs_yakuza');
select throws_ok(
	format(
		'insert into storage.objects (bucket_id, name, owner_id) values (''convention-documents'', ''%s/other.pdf'', auth.uid()::text)',
		pg_temp.event_id('pgtap-cons-a1')
	),
	'42501',
	null,
	'the event team without Cons uploads no file'
);
select is(
	pg_temp.rows_changed('delete from storage.objects where bucket_id = ''convention-documents'''),
	0,
	'nor removes one'
);

select pg_temp.sign_in('cs_staff_a');
select results_eq(
	$$ select name from storage.objects where bucket_id = 'convention-documents' $$,
	format($$ values ('%s/plan.pdf') $$, pg_temp.event_id('pgtap-cons-a1')),
	'the staff reads the file of a document it may read, and no other'
);

select pg_temp.sign_in('cs_member');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'convention-documents'),
	0,
	'a member reads no files'
);

select pg_temp.sign_in('cs_manager');
select is(
	pg_temp.rows_changed(format(
		'delete from storage.objects where bucket_id = ''convention-documents'' and name = ''%s/invoice.pdf''',
		pg_temp.event_id('pgtap-cons-a1')
	)),
	1,
	'Cons removes a file'
);


-- ---------------------------------------------------------------------------------------------------
-- Removing a convention
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_reader');
select is(
	pg_temp.rows_changed('delete from public.conventions'),
	0,
	'read access to Cons removes no convention'
);

select pg_temp.sign_in('cs_manager');
select is(
	pg_temp.rows_changed('delete from public.conventions where name = ''Con A pgtap'''),
	1,
	'Cons removes a convention'
);

select pg_temp.sign_out();
select results_eq(
	format(
		$$ select count(*)::int, count(convention_id)::int from public.con_editions where event_id in (%s, %s) $$,
		pg_temp.event_id('pgtap-cons-a1'),
		pg_temp.event_id('pgtap-cons-a2')
	),
	$$ values (2, 0) $$,
	'its editions stay under Evenementen, without a convention'
);
select results_eq(
	$$
		select
			(select count(*)::int from public.convention_contacts),
			(select count(*)::int from public.convention_agreements),
			(select count(*)::int from public.convention_practical_parts)
	$$,
	$$ values (0, 0, 0) $$,
	'its contacts, what was agreed and Praktisch go with it'
);
select is(
	(select count(*)::int from public.convention_documents),
	3,
	'the documents stay with their editions'
);


-- ---------------------------------------------------------------------------------------------------
-- Who may call the helpers
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select role,
			has_function_privilege(role, 'private.are_mail_addresses_valid(text[])', 'execute'),
			has_function_privilege(role, 'private.is_convention_staff(bigint)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false) $$,
	'only a signed-in member calls the helpers, which the policies and the check on conventions ask'
);

select * from finish();

rollback;
