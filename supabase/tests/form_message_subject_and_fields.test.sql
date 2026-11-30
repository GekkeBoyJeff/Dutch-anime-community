-- pgTAP tests for the subject and the fields of a form (migration form_message_subject_and_fields): submit_form_message()
-- stores both trimmed, keeps the fields in their order and drops anything else in them, and refuses a missing or long
-- subject and fields that are not a short list of labels with values. Everything runs in one transaction that is
-- rolled back at the end.

begin;

select plan(12);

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

-- Sends a form with this subject and these fields, as anon, from its own address so the limit per address never
-- gets in the way.
create function pg_temp.send(sender text, subject text, fields jsonb default '[]')
returns void
language sql
as $$
	select public.submit_form_message('help_mee', 'Name Surname', sender, subject, 'Ik kom al twee jaar naar de stand.', '/help-mee/', fields);
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. What is stored
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select lives_ok(
	$$ select pg_temp.send('fields@pgtap.invalid', '  Ik wil helpen op de stand ', '[
		{"label": " Discord ", "value": " @name.surname "},
		{"label": "Wanneer", "value": "Zaterdag, en een keer op zondag", "extra": "weg"},
		{"label": "Wat", "value": "De stand, de fotobooth"}
	]') $$,
	'anon sends a form with a subject and three fields'
);

select lives_ok(
	$$ select public.submit_form_message('contact', 'Name Surname', 'plain@pgtap.invalid', 'Een vraag', 'Hoi', '/contact/') $$,
	'a form without fields is sent as before'
);

reset role;

select is(
	(select subject from public.form_messages where email = 'fields@pgtap.invalid'),
	'Ik wil helpen op de stand',
	'the subject is stored trimmed'
);

select is(
	(select fields from public.form_messages where email = 'fields@pgtap.invalid'),
	'[
		{"label": "Discord", "value": "@name.surname"},
		{"label": "Wanneer", "value": "Zaterdag, en een keer op zondag"},
		{"label": "Wat", "value": "De stand, de fotobooth"}
	]'::jsonb,
	'the fields are stored trimmed, in their order, with only a label and a value'
);

select is(
	(select fields from public.form_messages where email = 'plain@pgtap.invalid'),
	'[]'::jsonb,
	'a form without fields stores an empty list'
);


-- ---------------------------------------------------------------------------------------------------
-- 2. What is refused
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select throws_ok(
	$$ select pg_temp.send('a@pgtap.invalid', '   ') $$,
	'22023',
	null,
	'an empty subject is refused'
);

select throws_ok(
	format($$ select pg_temp.send('a@pgtap.invalid', %L) $$, repeat('a', 201)),
	'22023',
	null,
	'a subject over 200 characters is refused'
);

select throws_ok(
	$$ select pg_temp.send('a@pgtap.invalid', 'Hoi', '{"label": "Discord", "value": "@name"}') $$,
	'22023',
	null,
	'fields that are not a list are refused'
);

select throws_ok(
	$$ select pg_temp.send('a@pgtap.invalid', 'Hoi', (select jsonb_agg(jsonb_build_object('label', 'Veld', 'value', 'x')) from generate_series(1, 11))) $$,
	'22023',
	null,
	'more than 10 fields are refused'
);

select throws_ok(
	$$ select pg_temp.send('a@pgtap.invalid', 'Hoi', '[{"value": "@name"}]') $$,
	'22023',
	null,
	'a field without a label is refused'
);

select throws_ok(
	$$ select pg_temp.send('a@pgtap.invalid', 'Hoi', '[{"label": "Discord", "value": "  "}]') $$,
	'22023',
	null,
	'a field with an empty value is refused'
);

reset role;

select is(
	(select count(*) from public.form_messages where email = 'a@pgtap.invalid'),
	0::bigint,
	'nothing of the refused forms was stored'
);

select * from finish();

rollback;
