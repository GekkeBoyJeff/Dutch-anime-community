-- pgTAP tests for the names of the forms (migration add_form_names): submit_form_message() stores the name of the form
-- it came from, trimmed, stores none for a call without it (a site built before the names), refuses a name longer than
-- 80 characters, and stays open to visitors. Everything runs in one transaction that is rolled back at the end; it
-- makes its own forms.

begin;

select plan(4);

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

-- Sends a form with this form name, as anon, from its own address so the limit per address never gets in the way.
create function pg_temp.send(sender text, form_name text)
returns void
language sql
as $$
	select public.submit_form_message(
		topic => 'help_mee',
		name => 'Name Surname',
		email => sender,
		subject => 'Ik wil helpen',
		message => 'Hoi',
		page => '/pgtap-help-mee/',
		form_name => form_name
	);
$$;

-- The form name stored with the form from this address. Security definer, so it reads the form whoever is signed in.
create function pg_temp.stored_name(sender text)
returns text
language sql
security definer
as $$
	select form_name from public.form_messages where email = sender;
$$;


-- ---------------------------------------------------------------------------------------------------
-- The name with a form
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select pg_temp.send('pgtap-fn-1@test.invalid', '  Help mee ');

select is(
	pg_temp.stored_name('pgtap-fn-1@test.invalid'),
	'Help mee',
	'a form keeps the name of the form it came from, trimmed'
);

select public.submit_form_message(
	topic => 'help_mee',
	name => 'Name Surname',
	email => 'pgtap-fn-2@test.invalid',
	subject => 'Ik wil helpen',
	message => 'Hoi',
	page => '/pgtap-help-mee/'
);

select is(
	pg_temp.stored_name('pgtap-fn-2@test.invalid'),
	null,
	'a site built before the names sends none, and the form still goes'
);

select throws_ok(
	$$ select pg_temp.send('pgtap-fn-3@test.invalid', repeat('x', 81)) $$,
	'22023',
	'A form name is at most 80 characters',
	'a name longer than 80 characters is refused'
);


reset role;

select is(
	(select has_function_privilege('anon', 'public.submit_form_message(public.message_topic, text, text, text, text, text, jsonb, text, text, text)', 'execute')),
	true,
	'a visitor may still send a form'
);

select * from finish();

rollback;
