-- pgTAP tests for the costs of an event (migration event_team_books_event_costs): the event team reads and adds the
-- costs of events but not Algemeen, and changes or removes none; uploads an invoice and reads back only its own; reads
-- the claims of one event through event_claims(), without rejected claims and without the account number; the year
-- overview adds up nothing for them; a member without edit access to Evenementen gets nothing; Geld keeps everything.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(20);

-- ---------------------------------------------------------------------------------------------------
-- Test people, an event, costs and claims, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9100000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-event-costs-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7910000000000000' || person.number,
	('e9100000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ec_event_manager', 'event_manager'),
		(2, 'ec_stand_staff', 'stand_staff'),
		(3, 'ec_head_yakuza', 'head_yakuza'),
		(4, 'ec_other_manager', 'event_manager')
) as person (number, handle, rank);

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-event-costs-con', 'con', 'published', 'Pgtap con', now() - interval '2 days', now() - interval '1 day', 'Jaarbeurs Utrecht');

insert into public.costs (event_id, description, category, amount_cents, spent_on, paid_with)
select id, 'Standhuur pgtap', 'stand_rent'::public.cost_category, 80000, current_date, 'dac_account'::public.cost_paid_with from public.events where slug = 'pgtap-event-costs-con'
union all
select null, 'Hosting pgtap', 'hosting', 1500, current_date, 'dac_account';

insert into public.expense_claims (member_id, event_id, description, amount_cents, receipt_date, receipt_path, iban, status, rejection_reason)
select member.id, event.id, claim.description, claim.amount_cents, current_date, member.id || '/bon.jpg', 'NL91ABNA0417164300',
	claim.status::public.expense_claim_status, claim.rejection_reason
from (
	values
		('Treinkaartje pgtap', 1840, 'open', null),
		('Snoep pgtap', 999, 'rejected', 'Geen bon')
) as claim (description, amount_cents, status, rejection_reason)
cross join public.members as member
cross join public.events as event
where member.discord_handle = 'ec_stand_staff' and event.slug = 'pgtap-event-costs-con';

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

-- The id of the test event. Security definer, so it is found whoever is signed in.
create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-event-costs-con';
$$;


-- ---------------------------------------------------------------------------------------------------
-- The event team: the costs of events
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ec_event_manager');
select is(
	(select count(*)::int from public.costs where description = 'Standhuur pgtap'),
	1,
	'the event manager reads the costs of an event'
);
select is(
	(select count(*)::int from public.costs where event_id is null),
	0,
	'the event manager reads no costs of Algemeen'
);
select lives_ok(
	format(
		$$ insert into public.costs (event_id, description, category, amount_cents, spent_on, paid_with)
		values (%s, 'Tape pgtap', 'material', 4215, current_date, 'dac_account') $$,
		pg_temp.event_id()
	),
	'the event manager adds a cost to an event'
);
select throws_ok(
	$$ insert into public.costs (event_id, description, category, amount_cents, spent_on, paid_with)
	values (null, 'Krant pgtap', 'print', 4680, current_date, 'dac_account') $$,
	'42501', null, 'the event manager cannot add a cost to Algemeen'
);

update public.costs set amount_cents = 1 where description = 'Standhuur pgtap';
delete from public.costs where description = 'Tape pgtap';
reset role;
select is(
	(select amount_cents from public.costs where description = 'Standhuur pgtap'),
	80000,
	'the event manager cannot change a cost'
);
select is(
	(select count(*)::int from public.costs where description = 'Tape pgtap'),
	1,
	'the event manager cannot remove a cost'
);


-- ---------------------------------------------------------------------------------------------------
-- The event team: invoices
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ec_event_manager');
select lives_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('receipts', 'costs/pgtap-tape.pdf', auth.uid()::text) $$,
	'the event manager uploads an invoice into costs/'
);
select throws_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('receipts', 'pgtap/bon.jpg', auth.uid()::text) $$,
	'42501', null, 'the event manager uploads nothing outside costs/'
);

select pg_temp.sign_in('ec_other_manager');
select is(
	(select count(*)::int from storage.objects where name = 'costs/pgtap-tape.pdf'),
	0,
	'another event manager does not read that invoice'
);

select pg_temp.sign_in('ec_event_manager');
select is(
	(select count(*)::int from storage.objects where name = 'costs/pgtap-tape.pdf'),
	1,
	'the event manager reads back the invoice they uploaded'
);
select is(
	(select paid_cents from public.year_overview(extract(year from current_date)::integer)),
	0::bigint,
	'the year overview adds up nothing for the event manager: it is Geld''s'
);


-- ---------------------------------------------------------------------------------------------------
-- The event team: the claims of one event
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	format($$ select description, amount_cents, status::text, name from public.event_claims(%s) $$, pg_temp.event_id()),
	$$ values ('Treinkaartje pgtap', 1840, 'open', 'Name Surname 2') $$,
	'the event manager reads the open claim of the event with who claimed it, and not the rejected one'
);
select is(
	(select count(*)::int from public.expense_claims where event_id = pg_temp.event_id()),
	0,
	'the event manager still reads no claims directly'
);
select ok(
	not exists (
		select 1
		from information_schema.parameters
		where specific_schema = 'public'
			and specific_name like 'event\_claims\_%'
			and parameter_mode = 'OUT'
			and parameter_name in ('iban', 'account_holder', 'receipt_path')
	),
	'event_claims() gives no account number and no receipt'
);


-- ---------------------------------------------------------------------------------------------------
-- Without edit access to Evenementen nothing; Geld keeps everything
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('ec_stand_staff');
select is(
	(select count(*)::int from public.costs where description = 'Standhuur pgtap'),
	0,
	'stand-staff reads no costs of an event'
);
select throws_ok(
	format(
		$$ insert into public.costs (event_id, description, category, amount_cents, spent_on, paid_with)
		values (%s, 'Stiekem pgtap', 'material', 100, current_date, 'dac_account') $$,
		pg_temp.event_id()
	),
	'42501', null, 'stand-staff adds no cost'
);
select is(
	(select count(*)::int from public.event_claims(pg_temp.event_id())),
	0,
	'stand-staff gets no claims of an event, not even their own'
);
select throws_ok(
	$$ insert into storage.objects (bucket_id, name, owner_id) values ('receipts', 'costs/pgtap-stiekem.pdf', auth.uid()::text) $$,
	'42501', null, 'stand-staff uploads no invoice'
);

select pg_temp.sign_in('ec_head_yakuza');
select is(
	(select count(*)::int from public.costs where description in ('Standhuur pgtap', 'Hosting pgtap', 'Tape pgtap')),
	3,
	'Geld reads the costs of events and of Algemeen'
);
select is(
	(select count(*)::int from public.event_claims(pg_temp.event_id())),
	1,
	'Geld reads the claims of an event too'
);

select * from finish();

rollback;
