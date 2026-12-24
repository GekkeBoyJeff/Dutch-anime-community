-- pgTAP tests for the module Cons: who has it, the conventions with their contacts, what was agreed, Informatie,
-- documents and files, the logo of a convention, and whether DAC has a stand or runs events there. Each group starts
-- from the setup above it: after every group but the last, the file rolls back to the savepoint shared_setup. The last
-- group is not rolled back, or finish() would find no checks at all.

begin;
\ir test_people.psql

select plan(88);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers, made as the database owner
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('cs_manager', 'event_manager');
select pg_temp.make_member('cs_yakuza', 'yakuza');
select pg_temp.make_member('cs_staff_a', 'stand_staff');
select pg_temp.make_member('cs_staff_b', 'stand_staff');
select pg_temp.make_member('cs_member');
select pg_temp.make_member('cs_editor', internal_role => 'editor');
select pg_temp.make_member('cs_reader', internal_role => 'treasurer');

-- The editor role gives Cons; the reader gets read access through the treasurer role, whose Cons cell is set to read
-- here, to try what read access allows.
update public.module_access set access = 'read' where internal_role = 'treasurer' and module = 'cons';

-- Supabase refuses deletes from storage tables unless this setting allows them for the test; RLS still decides which
-- rows someone may remove.
select set_config('storage.allow_delete_query', 'true', true);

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

savepoint shared_setup;

-- ===================================================================================================
-- Cons: who has Cons, who reads and changes the conventions, their contacts, what was agreed, Informatie and the
-- documents with their files, who links an edition to its convention, what removing a convention takes with it and what
-- stays, and who may call the helpers. Four cons: two editions of convention A, one of convention B, and one without a
-- convention.
-- ===================================================================================================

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

insert into public.conventions (name, short_name, has_stand, has_events, place, contact_member_id)
values
	('Con A pgtap', 'CA', true, false, 'Jaarbeurs Utrecht', (select id from public.members where discord_handle = 'cs_manager')),
	('Con B pgtap', 'CB', false, true, 'World Forum, Den Haag', null);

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

insert into public.convention_practical_parts (convention_id, position, title, facts)
values
	(pg_temp.convention_id('Con A pgtap'), 1, 'Parkeren en ov', '[{"label": "Auto", "value": "P1"}]'),
	(pg_temp.convention_id('Con A pgtap'), 2, 'Opbouw en afbouw', '[{"label": "Opbouw", "value": "Vrijdag 08:00"}]');

-- Documents of convention A: one for the staff of the first edition, one only for Cons, one for the staff of the
-- second edition; each with its file in the folder of its edition.
insert into public.convention_documents (event_id, name, storage_path, size_bytes, is_for_staff)
values
	(pg_temp.event_id('pgtap-cons-a1'), 'Plattegrond.pdf', pg_temp.event_id('pgtap-cons-a1') || '/plan.pdf', 880000, true),
	(pg_temp.event_id('pgtap-cons-a1'), 'Contract.pdf', pg_temp.event_id('pgtap-cons-a1') || '/contract.pdf', 210000, false),
	(pg_temp.event_id('pgtap-cons-a2'), 'Handleiding.pdf', pg_temp.event_id('pgtap-cons-a2') || '/manual.pdf', 2400000, true);

insert into storage.objects (bucket_id, name)
select 'convention-documents', storage_path from public.convention_documents;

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
select is((select count(*)::int from public.conventions where name like '% pgtap'), 2, 'Cons reads every convention');

select pg_temp.sign_in('cs_reader');
select is((select count(*)::int from public.conventions where name like '% pgtap'), 2, 'read access to Cons reads every convention too');

select pg_temp.sign_in('cs_yakuza');
select is((select count(*)::int from public.conventions where name like '% pgtap'), 2, 'the event team reads the conventions, to pick one for a con');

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
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Con C pgtap', 'CC', false, true, 'Keukenhof, Lisse') $$,
	'Cons makes a convention'
);
select is(
	(select contact_member_id from public.conventions where name = 'Con C pgtap'),
	pg_temp.member_id('cs_manager'),
	'whoever makes it keeps the contact'
);
select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('con c PGTAP', 'CC', false, true, 'Keukenhof, Lisse') $$,
	'23505',
	null,
	'a name is taken whatever its capitals'
);
select lives_ok(
	$$ update public.conventions set website = 'dutchcomiccon.com' where name = 'Con C pgtap' $$,
	'Cons changes a convention'
);

select pg_temp.sign_in('cs_reader');
select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Con D pgtap', 'CD', true, false, 'Ahoy') $$,
	'42501',
	null,
	'read access to Cons makes no convention'
);

select pg_temp.sign_in('cs_yakuza');
select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Con D pgtap', 'CD', true, false, 'Ahoy') $$,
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

select pg_temp.sign_in('cs_manager');
select is((select count(*)::int from public.convention_contacts), 1, 'Cons with edit access reads the contacts');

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
-- Informatie
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_reader');
select is((select count(*)::int from public.convention_practical_parts), 2, 'Cons reads every part of Informatie');

select pg_temp.sign_in('cs_staff_a');
select results_eq(
	$$ select title from public.convention_practical_parts order by position $$,
	$$ values ('Parkeren en ov'), ('Opbouw en afbouw') $$,
	'the staff of an edition reads every part of its convention'
);

select pg_temp.sign_in('cs_staff_b');
select is((select count(*)::int from public.convention_practical_parts), 0, 'and nothing of another convention');

select pg_temp.sign_in('cs_yakuza');
select results_eq(
	$$ select title from public.convention_practical_parts order by position $$,
	$$ values ('Parkeren en ov'), ('Opbouw en afbouw') $$,
	'the event team without Cons reads every part too'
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
	pg_temp.rows_changed('update public.convention_practical_parts set facts = ''[]'' where title = ''Opbouw en afbouw'''),
	1,
	'Cons changes a part'
);
select is(
	(select updated_by from public.convention_practical_parts where title = 'Opbouw en afbouw'),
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
	'its contacts, what was agreed and Informatie go with it'
);

-- ---------------------------------------------------------------------------------------------------
-- Who may call the helpers
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select role, has_function_privilege(role, 'private.is_convention_staff(bigint)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true), ('service_role', false) $$,
	'only a signed-in member calls the helper the policies ask'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- The logo of a convention: a new convention has none, Cons makes one with a logo and fills it in later, read access
-- does not, an empty path is refused, the bucket is public and takes only pictures, and only Cons with edit access
-- uploads, lists and removes the files.
-- ===================================================================================================

insert into public.conventions (name, short_name, has_stand, has_events, place)
values ('Con logo pgtap', 'CL', true, false, 'Breda');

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

select pg_temp.sign_in('cs_manager');

select is(
	pg_temp.rows_changed($$ update public.conventions set logo_path = 'logo.webp' where name = 'Con logo pgtap' $$),
	1,
	'Cons fills in the logo'
);

select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place, logo_path) values ('Con logo new pgtap', 'CN', true, false, 'Breda', 'new.webp') $$,
	'Cons makes a convention with a logo'
);

select pg_temp.sign_in('cs_reader');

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

select pg_temp.sign_in('cs_manager');

select lives_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('convention-logos', 'pgtap-logo.webp', auth.uid()::text) $$,
	'Cons uploads a logo'
);

select is(
	(select count(*)::integer from storage.objects where bucket_id = 'convention-logos' and name = 'pgtap-logo.webp'),
	1,
	'Cons reads the file back'
);

select pg_temp.sign_in('cs_reader');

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

select pg_temp.sign_in('cs_member');

select is(
	pg_temp.rows_changed($$ delete from storage.objects where bucket_id = 'convention-logos' $$),
	0,
	'A member without Cons removes nothing'
);

select pg_temp.sign_in('cs_manager');

select is(
	pg_temp.rows_changed($$ delete from storage.objects where bucket_id = 'convention-logos' and name = 'pgtap-logo.webp' $$),
	1,
	'Cons removes a logo'
);

rollback to savepoint shared_setup;

-- ===================================================================================================
-- What DAC does at a convention: the kind and its type are gone; a convention has a stand, events or both and never
-- neither, also when both are left out; Cons ticks and changes them, and a member without Cons does not. How the
-- conventions already there were carried over is not tested here: a test starts after every migration, without the rows
-- that were there before it.
-- ===================================================================================================

-- ---------------------------------------------------------------------------------------------------
-- The columns
-- ---------------------------------------------------------------------------------------------------

select hasnt_column('public', 'conventions', 'kind', 'a convention has no kind any more');
select hasnt_type('public', 'convention_kind', 'the type of the kind is gone');
select col_not_null('public', 'conventions', 'has_stand', 'whether DAC has a stand is always known');
select col_not_null('public', 'conventions', 'has_events', 'whether DAC runs events is always known');

-- ---------------------------------------------------------------------------------------------------
-- A stand, events or both, never neither
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_manager');

select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, place) values ('Heroes Made in Asia pgtap', 'HM', true, 'Gorinchem') $$,
	'Cons makes a convention with a stand alone'
);
select lives_ok(
	$$ insert into public.conventions (name, short_name, has_events, place) values ('Castlefest pgtap', 'CF', true, 'Lisse') $$,
	'Cons makes a convention with events alone'
);
select lives_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Dutch Comic Con pgtap', 'DCC', true, true, 'Jaarbeurs Utrecht') $$,
	'Cons makes a convention with a stand and events'
);
select results_eq(
	$$ select name, has_stand, has_events from public.conventions where name like '%pgtap' order by name $$,
	$$ values ('Castlefest pgtap', false, true), ('Dutch Comic Con pgtap', true, true), ('Heroes Made in Asia pgtap', true, false) $$,
	'what is left out is off'
);
select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, has_events, place) values ('Elfia pgtap', 'EL', false, false, 'Haarzuilens') $$,
	'23514',
	null,
	'a convention where DAC does neither is refused'
);
select throws_ok(
	$$ insert into public.conventions (name, short_name, place) values ('Elfia pgtap', 'EL', 'Haarzuilens') $$,
	'23514',
	null,
	'so is one that leaves both out'
);
select is(
	pg_temp.rows_changed('update public.conventions set has_stand = false where name = ''Dutch Comic Con pgtap'''),
	1,
	'Cons changes what DAC does at a convention'
);
select throws_ok(
	$$ update public.conventions set has_events = false where name = 'Dutch Comic Con pgtap' $$,
	'23514',
	null,
	'but never to neither'
);

-- ---------------------------------------------------------------------------------------------------
-- Only Cons
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('cs_member');

select throws_ok(
	$$ insert into public.conventions (name, short_name, has_stand, place) values ('Elfia pgtap', 'EL', true, 'Haarzuilens') $$,
	'42501',
	null,
	'a member without Cons makes no convention'
);
select is(
	pg_temp.rows_changed('update public.conventions set has_stand = true'),
	0,
	'nor changes what DAC does at one'
);

select * from finish();

rollback;
