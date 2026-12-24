-- pgTAP tests for the limit on the forms of the site (migration rate_limit_form_messages): per hour at most 3 forms from
-- one e-mail address, 10 from one IP and 50 in total, each refused with PT429; older forms do not count; the IP is kept
-- only as a keyed hash, out of reach of the API. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(13);

-- Someone without an account: the anon role, with the request headers PostgREST would set (or none).
create function pg_temp.as_anon(headers text default null)
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
	perform set_config('request.headers', coalesce(headers, ''), true);
	set local role anon;
end;
$$;

-- Sends one form from this address, as anon.
create function pg_temp.send(sender text)
returns void
language sql
as $$
	select public.submit_form_message('contact', 'Name Surname', sender, 'Een onderwerp', 'Hoi', '/contact/');
$$;


-- ---------------------------------------------------------------------------------------------------
-- 1. Per e-mail address
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon();

select lives_ok($$ select pg_temp.send('rate@pgtap.invalid') $$, 'the first form from an address is stored');
select lives_ok($$ select pg_temp.send('rate@pgtap.invalid') $$, 'the second too');
select lives_ok($$ select pg_temp.send('RATE@pgtap.invalid') $$, 'the third too, also in other capitals');
select throws_ok(
	$$ select pg_temp.send('rate@pgtap.invalid') $$,
	'PT429',
	null,
	'the fourth from one address within the hour is refused'
);

-- Three forms from another address, two hours ago.
reset role;
insert into public.form_messages (topic, page, name, email, subject, message, created_at)
select 'contact', '/contact/', 'Name Surname', 'old@pgtap.invalid', 'Een onderwerp', 'Hoi', now() - interval '2 hours'
from generate_series(1, 3);

select pg_temp.as_anon();
select lives_ok($$ select pg_temp.send('old@pgtap.invalid') $$, 'forms older than an hour do not count');


-- ---------------------------------------------------------------------------------------------------
-- 2. Per IP
-- ---------------------------------------------------------------------------------------------------

select pg_temp.as_anon('{"x-forwarded-for": "203.0.113.7, 10.0.0.1"}');

select lives_ok(
	$$ select pg_temp.send('ip-' || number || '@pgtap.invalid') from generate_series(1, 10) as number $$,
	'ten forms from one IP, each from another address, are stored'
);

select throws_ok(
	$$ select pg_temp.send('ip-11@pgtap.invalid') $$,
	'PT429',
	null,
	'the eleventh from that IP within the hour is refused'
);

select pg_temp.as_anon('{"x-forwarded-for": "198.51.100.20"}');
select lives_ok($$ select pg_temp.send('ip-11@pgtap.invalid') $$, 'another IP is not held back');

select throws_ok(
	$$ select * from private.form_submissions_by_ip $$,
	'42501',
	null,
	'anon cannot read the IP hashes'
);

reset role;

select is(
	(select count(*) from private.form_submissions_by_ip where ip_hash like '%203.0.113.7%' or ip_hash like '%198.51.100.20%'),
	0::bigint,
	'the IP itself is never stored'
);

-- Only the rows of this test: now() is the start of the transaction, so a form sent from the site in the last hour
-- (another IP) does not count.
select is(
	(select count(distinct ip_hash) from private.form_submissions_by_ip where char_length(ip_hash) = 64 and created_at = now()),
	2::bigint,
	'only a hash per IP'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. In total
-- ---------------------------------------------------------------------------------------------------

-- Fill the hour up to 50 forms, from addresses that are each under their own limit.
insert into public.form_messages (topic, page, name, email, subject, message)
select 'contact', '/contact/', 'Name Surname', 'fill-' || number || '@pgtap.invalid', 'Een onderwerp', 'Hoi'
from generate_series(1, 50 - (select count(*) from public.form_messages where created_at > now() - interval '1 hour')) as number;

select pg_temp.as_anon();

select throws_ok(
	$$ select pg_temp.send('new@pgtap.invalid') $$,
	'PT429',
	null,
	'past 50 forms in the hour, every new one is refused'
);

select lives_ok(
	$$ select public.submit_form_message('contact', 'Name Surname', 'bot@pgtap.invalid', 'Een onderwerp', 'Buy now', '/contact/', website => 'https://spam.example') $$,
	'a bot that fills in the honeypot still gets the same quiet answer'
);

reset role;

select * from finish();

rollback;
