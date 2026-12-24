-- pgTAP tests for the formatting and files of an answer (migration add_answer_files): that a member who answers uploads
-- into their own folder of mail-answer-files and nobody else's, and a member without Berichten uploads nothing; that
-- reply_to_message() stores the HTML and a row per file, with the size and type the bucket measured, and refuses a file
-- someone else uploaded, a file that is not there, too many files, too many megabytes and too much HTML, storing no
-- answer then; that a file is read by whoever may read its answer; that mail-sync turns a file into its part in Sent; and
-- that list_expired_files() names an old upload no answer took. Everything runs in one transaction that is rolled back at
-- the end; it makes its own people, mailboxes, mail, form and files.

begin;

select plan(25);

-- ---------------------------------------------------------------------------------------------------
-- Test people and mailboxes, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('ed000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-answer-files-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7970000000000000' || person.number,
	('ed000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'af_holder', 'yakuza'),
		(2, 'af_other_holder', 'yakuza'),
		(3, 'af_developer', 'member'),
		(4, 'af_oyabun', 'oyabun'),
		(5, 'af_member', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'web_developer' from public.members where discord_handle = 'af_developer';

-- af_holder holds mailbox a, af_other_holder mailbox b.
insert into public.mailboxes (address)
values
	('pgtap-af-a@dutchanimecommunity.nl'),
	('pgtap-af-b@dutchanimecommunity.nl');

insert into public.mailbox_holders (mailbox_id, member_id)
select mailbox.id, member.id
from public.mailboxes as mailbox
join public.members as member
	on (mailbox.address = 'pgtap-af-a@dutchanimecommunity.nl' and member.discord_handle = 'af_holder')
	or (mailbox.address = 'pgtap-af-b@dutchanimecommunity.nl' and member.discord_handle = 'af_other_holder');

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

-- mail-sync, with the secret key.
create function pg_temp.as_mail_sync()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
	set local role service_role;
end;
$$;

-- The lookups below read as the owner, whoever is signed in.
create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

-- A path in the folder of a test person: "<member id>/<name>".
create function pg_temp.path_of(handle text, file_name text)
returns text
language sql
security definer
as $$
	select id || '/' || file_name from public.members where discord_handle = handle;
$$;

create function pg_temp.answer(mail_body text)
returns public.mail_messages
language sql
security definer
as $$
	select * from public.mail_messages where body = mail_body;
$$;

create function pg_temp.conversation_id(mail_message_id text)
returns bigint
language sql
security definer
as $$
	select conversation_id from public.mail_messages where message_id = mail_message_id;
$$;

-- How many rows of a file of an answer point at a path in the bucket.
create function pg_temp.count_file_rows(file_path text)
returns integer
language sql
security definer
as $$
	select count(*)::int from public.mail_attachments where storage_path = file_path;
$$;

-- The files of this test that list_expired_files() names, asked as the database owner.
create function pg_temp.expired_answer_files()
returns setof text
language sql
as $$
	select path from public.list_expired_files()
	where bucket = 'mail-answer-files' and path like '%/af-%'
	order by path;
$$;

-- An upload into a test person's folder, as the member themselves, with the size and type the bucket measures.
create function pg_temp.upload(handle text, file_name text, size_bytes bigint)
returns void
language plpgsql
as $$
begin
	insert into storage.objects (bucket_id, name, metadata)
	values (
		'mail-answer-files',
		pg_temp.path_of(handle, file_name),
		jsonb_build_object('size', size_bytes, 'mimetype', 'application/pdf')
	);
end;
$$;

-- A mail that comes in to mailbox a and one to mailbox b, the way mail-sync stores them, and a form of the site.
select pg_temp.as_mail_sync();
insert into public.mail_messages (direction, mailbox_id, message_id, from_address, to_address, subject, body)
select 'in', id, '<af-' || right(split_part(address, '@', 1), 1) || '@pgtap.invalid>', 'klant@pgtap.invalid', address, 'Een vraag', 'Hoi, een vraag'
from public.mailboxes
where address in ('pgtap-af-a@dutchanimecommunity.nl', 'pgtap-af-b@dutchanimecommunity.nl');
select pg_temp.sign_out();

select public.submit_form_message('contact', 'Name Surname', 'formulier-af@pgtap.invalid', 'Een onderwerp', 'Een vraag.', '/contact/');


-- ---------------------------------------------------------------------------------------------------
-- 1. Uploading (5)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('af_holder');
select lives_ok($$ select pg_temp.upload('af_holder', 'af-plattegrond.pdf', 240000) $$, 'a holder uploads into their own folder');
select throws_ok(
	$$ select pg_temp.upload('af_other_holder', 'af-stiekem.pdf', 1000) $$,
	'42501',
	null,
	'not into someone else''s folder'
);
select is(
	(select count(*)::int from storage.objects where bucket_id = 'mail-answer-files'),
	1,
	'and reads back only their own upload'
);

select pg_temp.sign_in('af_member');
select throws_ok(
	$$ select pg_temp.upload('af_member', 'af-lid.pdf', 1000) $$,
	'42501',
	null,
	'a member who answers nothing uploads nothing'
);

select pg_temp.sign_in('af_other_holder');
select pg_temp.upload('af_other_holder', 'af-andere.pdf', 1000);
select is(
	(select count(*)::int from storage.objects where bucket_id = 'mail-answer-files'),
	1,
	'another holder reads only their own upload, not the first holder''s'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. Answering with formatting and files (11)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('af_holder');
select lives_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Hoi, hierbij de plattegrond.', null, 'Hoi, hierbij de <strong>plattegrond</strong>.', %L) $$,
		pg_temp.conversation_id('<af-a@pgtap.invalid>'),
		jsonb_build_array(jsonb_build_object('path', pg_temp.path_of('af_holder', 'af-plattegrond.pdf'), 'file_name', 'Plattegrond zaal.pdf'))
	),
	'a holder answers with formatting and a file of their own'
);
select is(
	(pg_temp.answer('Hoi, hierbij de plattegrond.')).html,
	'Hoi, hierbij de <strong>plattegrond</strong>.',
	'the HTML is stored beside the plain text'
);
select results_eq(
	format(
		$$ select file_name, content_type, size_bytes, storage_path, part from public.mail_attachments where mail_message_id = %s $$,
		(pg_temp.answer('Hoi, hierbij de plattegrond.')).id
	),
	format(
		$$ values ('Plattegrond zaal.pdf', 'application/pdf', 240000, %L, null::text) $$,
		pg_temp.path_of('af_holder', 'af-plattegrond.pdf')
	),
	'its file gets a row with the name given and the size and type the bucket measured, in the bucket until it is sent'
);

select throws_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Met het bestand van een ander', null, null, %L) $$,
		pg_temp.conversation_id('<af-a@pgtap.invalid>'),
		jsonb_build_array(jsonb_build_object('path', pg_temp.path_of('af_other_holder', 'af-andere.pdf'), 'file_name', 'Andere.pdf'))
	),
	'42501',
	null,
	'a file someone else uploaded is refused'
);
select is_empty(
	$$ select 1 from public.mail_messages where body = 'Met het bestand van een ander' $$,
	'and the answer is not stored either'
);
select throws_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Met een bestand dat er niet is', null, null, %L) $$,
		pg_temp.conversation_id('<af-a@pgtap.invalid>'),
		jsonb_build_array(jsonb_build_object('path', pg_temp.path_of('af_holder', 'af-weg.pdf'), 'file_name', 'Weg.pdf'))
	),
	'22023',
	null,
	'a file that was never uploaded is refused'
);

select pg_temp.upload('af_holder', 'af-groot-1.pdf', 9000000);
select pg_temp.upload('af_holder', 'af-groot-2.pdf', 9000000);
select pg_temp.upload('af_holder', 'af-groot-3.pdf', 9000000);
select throws_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Met te veel megabytes', null, null, %L) $$,
		pg_temp.conversation_id('<af-a@pgtap.invalid>'),
		jsonb_build_array(
			jsonb_build_object('path', pg_temp.path_of('af_holder', 'af-groot-1.pdf'), 'file_name', 'Groot 1.pdf'),
			jsonb_build_object('path', pg_temp.path_of('af_holder', 'af-groot-2.pdf'), 'file_name', 'Groot 2.pdf'),
			jsonb_build_object('path', pg_temp.path_of('af_holder', 'af-groot-3.pdf'), 'file_name', 'Groot 3.pdf')
		)
	),
	'22023',
	null,
	'files of more than 20 MB together are refused'
);
select throws_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Met te veel bestanden', null, null, %L) $$,
		pg_temp.conversation_id('<af-a@pgtap.invalid>'),
		(
			select jsonb_agg(jsonb_build_object('path', pg_temp.path_of('af_holder', 'af-' || number || '.pdf'), 'file_name', number || '.pdf'))
			from generate_series(1, 11) as number
		)
	),
	'22023',
	null,
	'more than 10 files are refused'
);
select throws_ok(
	format(
		$$ select public.reply_to_message(null, %s, 'Met te veel opmaak', null, %L) $$,
		pg_temp.conversation_id('<af-a@pgtap.invalid>'),
		repeat('a', 200001)
	),
	'22023',
	null,
	'HTML of more than 200000 characters is refused'
);

select pg_temp.sign_in('af_oyabun');
select pg_temp.upload('af_oyabun', 'af-formulier.pdf', 5000);
select lives_ok(
	format(
		$$ select public.reply_to_message(%s, null, 'Antwoord op het formulier met een bestand', null, null, %L) $$,
		(select id from public.form_messages where email = 'formulier-af@pgtap.invalid'),
		jsonb_build_array(jsonb_build_object('path', pg_temp.path_of('af_oyabun', 'af-formulier.pdf'), 'file_name', 'Formulier.pdf'))
	),
	'the Oyabun answers a form with a file of their own'
);
-- Counted as the owner: RLS gives the files in contact@ to whoever may use that mailbox.
select is(
	pg_temp.count_file_rows(pg_temp.path_of('af_oyabun', 'af-formulier.pdf')),
	1,
	'which gets its row'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. Reading the file of an answer (3)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('af_developer');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'mail-answer-files' and name = pg_temp.path_of('af_holder', 'af-plattegrond.pdf')),
	1,
	'a web developer, who may read every mailbox, reads the file of an answer in it'
);

select pg_temp.sign_in('af_other_holder');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'mail-answer-files' and name = pg_temp.path_of('af_holder', 'af-plattegrond.pdf')),
	0,
	'a holder of another mailbox does not'
);

select pg_temp.sign_in('af_member');
select is_empty($$ select 1 from storage.objects where bucket_id = 'mail-answer-files' $$, 'nor does a member without Berichten');


-- ---------------------------------------------------------------------------------------------------
-- 4. mail-sync puts a file in Sent (3)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_mail_sync();
select throws_ok(
	format(
		$$ update public.mail_attachments set part = '2' where storage_path = %L $$,
		pg_temp.path_of('af_holder', 'af-plattegrond.pdf')
	),
	'23514',
	null,
	'a file is never both a part on the server and a file in the bucket'
);
select lives_ok(
	format(
		$$ update public.mail_attachments set part = '2', storage_path = null where storage_path = %L $$,
		pg_temp.path_of('af_holder', 'af-plattegrond.pdf')
	),
	'mail-sync turns the file into its part in Sent'
);

select pg_temp.sign_in('af_holder');
select throws_ok(
	$$ update public.mail_attachments set part = '3' $$,
	'42501',
	null,
	'the browser changes no file'
);


-- ---------------------------------------------------------------------------------------------------
-- 5. Uploads no answer took (2)
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();

-- An upload from two days ago that no answer took, one from a moment ago, and one from two days ago that waits to be sent.
update storage.objects
set created_at = now() - interval '2 days'
where bucket_id = 'mail-answer-files'
	and name in (
		pg_temp.path_of('af_other_holder', 'af-andere.pdf'),
		pg_temp.path_of('af_oyabun', 'af-formulier.pdf'),
		-- Sent and turned into its part: the bucket no longer needs it.
		pg_temp.path_of('af_holder', 'af-plattegrond.pdf')
	);

select set_eq(
	$$ select * from pg_temp.expired_answer_files() $$,
	format(
		$$ values (%L), (%L) $$,
		pg_temp.path_of('af_holder', 'af-plattegrond.pdf'),
		pg_temp.path_of('af_other_holder', 'af-andere.pdf')
	),
	'list_expired_files() names the uploads older than a day that no answer waits for'
);
select ok(
	pg_temp.path_of('af_holder', 'af-groot-1.pdf') not in (select * from pg_temp.expired_answer_files()),
	'and not an upload from a moment ago'
);


-- ---------------------------------------------------------------------------------------------------
-- 6. Without an account (1)
-- ---------------------------------------------------------------------------------------------------

reset role;
set local role anon;
select throws_ok(
	format($$ select public.reply_to_message(null, %s, 'Als bezoeker') $$, pg_temp.conversation_id('<af-a@pgtap.invalid>')),
	'42501',
	null,
	'anon may not answer'
);

select * from finish();

rollback;
