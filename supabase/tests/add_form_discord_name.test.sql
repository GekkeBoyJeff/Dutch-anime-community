-- pgTAP tests for the Discord name of a form (migration add_form_discord_name): submit_form_message() stores it cleaned
-- (without "@", in lower case), stores nothing for an empty field or a call without it, refuses what cannot be a
-- Discord name, and still stores nothing a bot filled in; the column refuses an uncleaned name; and the Oyabun reads the
-- name of a form and the member who has it, as "Berichten › Formulieren" does. Everything runs in one transaction that
-- is rolled back at the end; it makes its own people and forms.

begin;

select plan(11);

-- Someone without an account: the anon role, no claims and no request headers.
create function pg_temp.as_anon()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
	perform set_config('request.headers', '', true);
	set local role anon;
end;
$$;

-- Sends a form with this Discord name, as anon, from its own address so the limit per address never gets in the way.
create function pg_temp.send(sender text, discord_handle text)
returns void
language sql
as $$
	select public.submit_form_message(
		topic => 'contact',
		name => 'Name Surname',
		email => sender,
		subject => 'Een vraag',
		message => 'Hoi',
		page => '/contact/',
		discord_handle => discord_handle
	);
$$;

-- The Discord name stored with the form from this address. Security definer, so it reads the form whoever is signed in.
create function pg_temp.stored_handle(sender text)
returns text
language sql
security definer
as $$
	select discord_handle from public.form_messages where email = sender;
$$;

-- The Oyabun, and a member whose Discord name a form gives.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('eb000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-form-discord-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, joined_at)
select '7950000000000000' || person.number,
	('eb000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank,
	'2025-03-01'
from (
	values
		(1, 'fd_oyabun', 'oyabun'),
		(2, 'fd_member.name', 'member')
) as person (number, handle, rank);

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


-- ---------------------------------------------------------------------------------------------------
-- 1. What is stored
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select pg_temp.send('capitals@pgtap.invalid', '  @Name.Surname ');
select is(
	pg_temp.stored_handle('capitals@pgtap.invalid'),
	'name.surname',
	'a Discord name is stored without "@", spaces and capitals'
);

select pg_temp.send('empty@pgtap.invalid', '  ');
select is(
	pg_temp.stored_handle('empty@pgtap.invalid'),
	null,
	'an empty Discord name stores nothing'
);

select lives_ok(
	$$ select public.submit_form_message('contact', 'Name Surname', 'without@pgtap.invalid', 'Een vraag', 'Hoi', '/contact/') $$,
	'a form without a Discord name is sent as before'
);
select is(
	pg_temp.stored_handle('without@pgtap.invalid'),
	null,
	'and stores no Discord name'
);

select lives_ok(
	$$ select public.submit_form_message('contact', 'Name Surname', 'bot@pgtap.invalid', 'Een vraag', 'Buy now', '/contact/', website => 'https://spam.example', discord_handle => 'spam.bot') $$,
	'a form a bot filled in does not fail'
);

reset role;

select is(
	(select count(*) from public.form_messages where email = 'bot@pgtap.invalid'),
	0::bigint,
	'but stores nothing'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. What is refused
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select throws_ok(
	$$ select pg_temp.send('refused@pgtap.invalid', 'not a name!') $$,
	'22023',
	'Not a Discord name',
	'a name with spaces and signs Discord does not allow is refused'
);

select throws_ok(
	format($$ select pg_temp.send('refused@pgtap.invalid', %L) $$, repeat('a', 33)),
	'22023',
	'Not a Discord name',
	'a name over 32 characters is refused'
);

reset role;

select throws_ok(
	$$ insert into public.form_messages (topic, page, name, email, subject, message, discord_handle)
	values ('contact', '/contact/', 'Name Surname', 'direct@pgtap.invalid', 'Een vraag', 'Hoi', '@Name.Surname') $$,
	'23514',
	null,
	'the column holds only a cleaned Discord name'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. What the Oyabun reads
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();
select pg_temp.send('member@pgtap.invalid', '@FD_Member.Name');

select pg_temp.sign_in('fd_oyabun');

select is(
	(select discord_handle from public.form_messages where email = 'member@pgtap.invalid'),
	'fd_member.name',
	'the Oyabun reads the Discord name of a form'
);

select is(
	(
		select joined_at
		from public.members
		where discord_handle = (select discord_handle from public.form_messages where email = 'member@pgtap.invalid')
	),
	'2025-03-01'::timestamptz,
	'and the member who has it, with since when they are a member'
);

select * from finish();

rollback;
