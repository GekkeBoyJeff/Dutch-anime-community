-- pgTAP tests for Geld: who reads and writes costs, incomes, Ko-fi names, claims and balances; the steps of a claim and
-- who takes each; how a paid claim was paid; the totals; Ko-fi donations and the supporter tier; the Thank you wall;
-- who reads and uploads receipts; and a deleted account.

begin;
\ir test_people.psql

select plan(78);

-- ---------------------------------------------------------------------------------------------------
-- Test people and an event, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

select pg_temp.make_member('mo_member');
select pg_temp.make_member('mo_stand_staff', 'stand_staff', name => 'Name Surname 2');
select pg_temp.make_member('mo_yakuza', 'yakuza');
select pg_temp.make_member('mo_treasurer', 'yakuza', 'treasurer', name => 'Name Surname 4');
select pg_temp.make_member('mo_head_yakuza', 'head_yakuza');
select pg_temp.make_member('mo_event_manager', 'event_manager');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-money-con', 'con', 'published', 'Dutch Comic Con winter', now() + interval '1 day', now() + interval '2 days', 'Jaarbeurs Utrecht');

-- The ids of test rows. Security definer, so they find the row whoever is signed in; RLS would hide it from most.
create function pg_temp.event_id()
returns bigint
language sql
security definer
as $$
	select id from public.events where slug = 'pgtap-money-con';
$$;

create function pg_temp.claim_id(claim_description text)
returns bigint
language sql
security definer
as $$
	select id from public.expense_claims where description = claim_description;
$$;


-- ---------------------------------------------------------------------------------------------------
-- RLS is on everywhere
-- ---------------------------------------------------------------------------------------------------

select ok(
	(select bool_and(relrowsecurity) from pg_class where oid in (
		'public.costs'::regclass, 'public.incomes'::regclass, 'public.kofi_names'::regclass,
		'public.expense_claims'::regclass, 'public.money_years'::regclass
	)),
	'every money table has RLS on'
);


-- ---------------------------------------------------------------------------------------------------
-- Submitting a claim: from stand-staff up, in your own name, with a receipt in your own folder
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mo_member');
select throws_ok(
	format(
		$$ insert into public.expense_claims (description, amount_cents, receipt_date, receipt_path) values ('Snacks', 500, current_date, '%s/bon.jpg') $$,
		pg_temp.member_id('mo_member')
	),
	'42501', null, 'a plain member cannot submit a claim (V29)'
);
select throws_ok(
	format($$ insert into storage.objects (bucket_id, name) values ('receipts', '%s/bon.jpg') $$, pg_temp.member_id('mo_member')),
	'42501', null, 'a plain member cannot upload a receipt'
);

select pg_temp.sign_in('mo_stand_staff');
select lives_ok(
	format($$ insert into storage.objects (bucket_id, name) values ('receipts', '%s/bon-trein.jpg') $$, pg_temp.member_id('mo_stand_staff')),
	'stand-staff uploads a receipt into their own folder'
);
select throws_ok(
	format($$ insert into storage.objects (bucket_id, name) values ('receipts', '%s/bon.jpg') $$, pg_temp.member_id('mo_yakuza')),
	'42501', null, 'stand-staff cannot upload into someone else''s folder'
);
select throws_ok(
	$$ insert into storage.objects (bucket_id, name) values ('receipts', 'costs/factuur.pdf') $$,
	'42501', null, 'stand-staff cannot upload an invoice for a cost'
);
select lives_ok(
	format(
		$$ insert into public.expense_claims (event_id, description, amount_cents, receipt_date, receipt_path, iban, account_holder)
		values (%s, 'Treinkaartje pgtap', 1840, current_date, '%s/bon-trein.jpg', 'NL91ABNA0417164300', 'N. Surname') $$,
		pg_temp.event_id(), pg_temp.member_id('mo_stand_staff')
	),
	'stand-staff submits a claim'
);
select throws_ok(
	format(
		$$ insert into public.expense_claims (member_id, description, amount_cents, receipt_date, receipt_path) values (%s, 'Namens een ander', 500, current_date, '%s/bon.jpg') $$,
		pg_temp.member_id('mo_yakuza'), pg_temp.member_id('mo_yakuza')
	),
	'42501', null, 'nobody submits a claim in someone else''s name'
);
select throws_ok(
	format(
		$$ insert into public.expense_claims (description, amount_cents, receipt_date, receipt_path) values ('Andermans bon', 500, current_date, '%s/bon.jpg') $$,
		pg_temp.member_id('mo_yakuza')
	),
	'42501', null, 'a claim must point at a receipt in your own folder'
);
select throws_ok(
	format(
		$$ insert into public.expense_claims (description, amount_cents, receipt_date, receipt_path, status) values ('Meteen goed', 500, current_date, '%s/bon.jpg', 'approved') $$,
		pg_temp.member_id('mo_stand_staff')
	),
	'42501', null, 'a claim cannot be submitted as already approved'
);
select is((select status::text from public.expense_claims where description = 'Treinkaartje pgtap' and member_id = pg_temp.member_id('mo_stand_staff')), 'open', 'a new claim is open');
select throws_ok(
	format($$ update public.expense_claims set status = 'approved' where id = %s $$, pg_temp.claim_id('Treinkaartje pgtap')),
	'42501', null, 'a claimant cannot change the status of their claim'
);
select is((select count(*)::int from public.costs), 0, 'stand-staff reads no costs');
select is((select count(*)::int from public.incomes), 0, 'stand-staff reads no incomes');

select pg_temp.sign_in('mo_event_manager');
select lives_ok(
	format(
		$$ insert into storage.objects (bucket_id, name) values ('receipts', '%1$s/bon-tape.jpg');
		insert into public.expense_claims (event_id, description, amount_cents, receipt_date, receipt_path)
		values (%2$s, 'Tape', 4215, current_date, '%1$s/bon-tape.jpg') $$,
		pg_temp.member_id('mo_event_manager'), pg_temp.event_id()
	),
	'an event manager submits a claim without an account number'
);
select is((select count(*)::int from public.expense_claims), 1, 'a claimant reads only their own claims');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'receipts'),
	1,
	'a claimant reads only their own receipts'
);

select pg_temp.sign_out();
select is(
	(select count(*)::int from public.notifications where member_id = pg_temp.member_id('mo_treasurer') and kind = 'expense_claims'),
	2,
	'the treasurer is told about each new claim'
);

-- The treasurer's own claim, made as the owner (the treasurer may submit one like anyone).
insert into public.expense_claims (member_id, description, amount_cents, receipt_date, receipt_path)
select id, 'Tanken pgtap', 3150, current_date, id || '/bon-tanken.jpg' from public.members where discord_handle = 'mo_treasurer';


-- ---------------------------------------------------------------------------------------------------
-- Approving and rejecting: Geld only, never your own claim
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mo_yakuza');
select is((select count(*)::int from public.expense_claims), 0, 'a yakuza without Geld reads no claims');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'receipts' and name = pg_temp.member_id('mo_stand_staff') || '/bon-trein.jpg'),
	0,
	'a yakuza without Geld reads no one else''s receipt'
);
select throws_ok(
	format('select public.approve_expense_claim(%s)', pg_temp.claim_id('Treinkaartje pgtap')),
	'42501', null, 'a yakuza without Geld cannot approve'
);

select pg_temp.sign_in('mo_treasurer');
select ok((select count(*)::int from public.expense_claims) >= 3, 'the treasurer reads every claim');
select is(
	(select count(*)::int from storage.objects where bucket_id = 'receipts' and name = pg_temp.member_id('mo_stand_staff') || '/bon-trein.jpg'),
	1,
	'the treasurer reads someone else''s receipt'
);
select throws_ok(
	format('select public.approve_expense_claim(%s)', pg_temp.claim_id('Tanken pgtap')),
	'42501', null, 'the treasurer cannot approve their own claim'
);
select throws_ok(
	format($$ select public.reject_expense_claim(%s, 'Geen bon') $$, pg_temp.claim_id('Tanken pgtap')),
	'42501', null, 'the treasurer cannot reject their own claim'
);
select lives_ok(format('select public.approve_expense_claim(%s)', pg_temp.claim_id('Treinkaartje pgtap')), 'the treasurer approves a claim');
select lives_ok(format('select public.approve_expense_claim(%s)', pg_temp.claim_id('Tape')), 'the treasurer approves another claim');
select throws_ok(
	format('select public.approve_expense_claim(%s)', pg_temp.claim_id('Treinkaartje pgtap')),
	'23514', null, 'an approved claim cannot be approved again'
);
select is(
	(select count(*)::int from public.costs where expense_claim_id is not null and description in ('Treinkaartje pgtap', 'Tape')),
	0,
	'an approved claim is not a cost yet'
);

select pg_temp.sign_in('mo_head_yakuza');
select lives_ok(format('select public.approve_expense_claim(%s)', pg_temp.claim_id('Tanken pgtap')), 'the hoofd yakuza approves the treasurer''s claim');
select lives_ok(
	format($$ select public.reject_expense_claim(%s, 'De bon is niet leesbaar', 'Kun je een scherpere foto sturen?') $$, pg_temp.claim_id('Tanken pgtap')),
	'an approved claim can still be rejected'
);
select pg_temp.sign_out();
select is(
	(select body from public.notifications where member_id = pg_temp.member_id('mo_treasurer') and title = 'Je declaratie is afgekeurd'),
	'Name: “Kun je een scherpere foto sturen?”',
	'the claimant gets a push with the word of who rejected it'
);
select is((select rejection_reason from public.expense_claims where id = pg_temp.claim_id('Tanken pgtap')), 'De bon is niet leesbaar', 'the reason is kept');

select pg_temp.sign_in('mo_treasurer');
select throws_ok(
	format('select public.approve_expense_claim(%s)', pg_temp.claim_id('Tanken pgtap')),
	'23514', null, 'a rejected claim cannot be approved'
);


-- ---------------------------------------------------------------------------------------------------
-- Paying: approved claims only, all or nothing, and only then a cost
-- ---------------------------------------------------------------------------------------------------

select throws_ok(
	format('select public.mark_expense_claims_paid(array[%s, %s])', pg_temp.claim_id('Treinkaartje pgtap'), pg_temp.claim_id('Tanken pgtap')),
	'23514', null, 'one claim that is not approved stops the payment'
);
select is((select status::text from public.expense_claims where id = pg_temp.claim_id('Treinkaartje pgtap')), 'approved', 'and nothing was paid');

select pg_temp.sign_in('mo_yakuza');
select throws_ok(
	format('select public.mark_expense_claims_paid(array[%s])', pg_temp.claim_id('Treinkaartje pgtap')),
	'42501', null, 'a yakuza without Geld cannot mark claims paid'
);

select pg_temp.sign_in('mo_treasurer');
select is(
	public.mark_expense_claims_paid(array[pg_temp.claim_id('Treinkaartje pgtap'), pg_temp.claim_id('Tape')]),
	2,
	'the treasurer marks two approved claims paid'
);
select is(
	(select count(*)::int from public.costs where expense_claim_id in (pg_temp.claim_id('Treinkaartje pgtap'), pg_temp.claim_id('Tape'))),
	2,
	'a paid claim becomes a cost'
);
select is(
	(select event_id from public.costs where expense_claim_id = pg_temp.claim_id('Treinkaartje pgtap')),
	pg_temp.event_id(),
	'under the event it was for'
);
select throws_ok(
	format('select public.mark_expense_claims_paid(array[%s])', pg_temp.claim_id('Treinkaartje pgtap')),
	'23514', null, 'a claim is paid only once'
);
delete from public.costs where expense_claim_id = pg_temp.claim_id('Tape');
select is(
	(select count(*)::int from public.costs where expense_claim_id = pg_temp.claim_id('Tape')),
	1,
	'the cost of a paid claim cannot be removed'
);
select pg_temp.sign_out();
select is(
	(select body from public.notifications where member_id = pg_temp.member_id('mo_stand_staff') and title = 'Je declaratie is betaald'),
	'€ 18,40 voor Treinkaartje pgtap staat op je rekening.',
	'the claimant gets a push that it is on their account'
);
select is(
	(select body from public.notifications where member_id = pg_temp.member_id('mo_event_manager') and title = 'Je declaratie is betaald'),
	'€ 42,15 voor Tape, contant.',
	'without an account number the push says cash'
);
select is(
	(select paid_in_cash from public.expense_claims where id = pg_temp.claim_id('Treinkaartje pgtap')),
	false,
	'a claim paid with an account number remembers it was paid to the account'
);
select is(
	(select paid_in_cash from public.expense_claims where id = pg_temp.claim_id('Tape')),
	true,
	'a claim paid without an account number remembers it was paid in cash'
);
select throws_ok(
	format('update public.expense_claims set paid_in_cash = false where id = %s', pg_temp.claim_id('Tanken pgtap')),
	'23514', null, 'a claim that is not paid cannot say how it was paid'
);
select throws_ok(
	format('update public.expense_claims set paid_in_cash = null where id = %s', pg_temp.claim_id('Tape')),
	'23514', null, 'a paid claim cannot lack how it was paid'
);

select pg_temp.sign_in('mo_stand_staff');
select is(
	(select name from public.money_people(array[pg_temp.member_id('mo_treasurer'), pg_temp.member_id('mo_yakuza')])),
	'Name Surname 4',
	'a claimant gets the name of who paid their claim, and nobody else'
);
select throws_ok(
	format('update public.expense_claims set paid_in_cash = true where id = %s', pg_temp.claim_id('Treinkaartje pgtap')),
	'42501', null, 'a claimant cannot change how their claim was paid'
);
select throws_ok(
	format(
		$$ insert into public.expense_claims (description, amount_cents, receipt_date, receipt_path, paid_in_cash) values ('Meteen contant', 500, current_date, '%s/bon.jpg', true) $$,
		pg_temp.member_id('mo_stand_staff')
	),
	'42501', null, 'a claim cannot be submitted as paid in cash'
);

select pg_temp.sign_in('mo_treasurer');
select throws_ok(
	format('update public.expense_claims set paid_in_cash = true where id = %s', pg_temp.claim_id('Treinkaartje pgtap')),
	'42501', null, 'Geld cannot change how a claim was paid either'
);


-- ---------------------------------------------------------------------------------------------------
-- Costs, incomes and the year: Geld only
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mo_treasurer');
select lives_ok(
	format(
		$$ insert into public.costs (event_id, description, category, amount_cents, spent_on, paid_with)
		values (%s, 'Standhuur', 'stand_rent', 80000, '2031-03-01', 'dac_account'), (null, 'DAC Krant', 'print', 4680, '2031-03-02', 'dac_account') $$,
		pg_temp.event_id()
	),
	'the treasurer adds costs'
);
select throws_ok(
	$$ insert into public.costs (description, amount_cents, spent_on, paid_with) values ('Zonder categorie', 100, '2031-03-01', 'cash') $$,
	'23514', null, 'a cost DAC paid itself needs a category'
);
select lives_ok(
	$$ insert into public.incomes (kind, source, description, amount_cents, received_on) values ('sponsor', 'Name Surname', 'Advertentie', 15000, '2031-04-01') $$,
	'the treasurer adds an income'
);
select throws_ok(
	$$ insert into public.incomes (kind, source, amount_cents, received_on) values ('kofi', 'nep', 500, '2031-04-01') $$,
	'42501', null, 'nobody adds a Ko-fi donation by hand'
);
select lives_ok(
	$$ insert into public.money_years (year, start_balance_cents) values (2031, 100000) $$,
	'the treasurer sets the balance on 1 January'
);
select lives_ok(
	$$ insert into storage.objects (bucket_id, name) values ('receipts', 'costs/factuur.pdf') $$,
	'the treasurer uploads an invoice for a cost'
);
select is(
	(select sum(amount_cents)::int from public.costs where event_id = pg_temp.event_id()),
	80000 + 1840 + 4215,
	'the costs of an event: its own costs and its paid claims'
);

select pg_temp.sign_out();
insert into public.costs (description, category, amount_cents, spent_on, paid_with)
values ('Vorig jaar', 'hosting', 999, '2030-12-31', 'dac_account');

select pg_temp.sign_in('mo_treasurer');
select results_eq(
	'select start_balance_cents, received_cents, paid_cents, end_balance_cents from public.year_overview(2031)',
	$$ values (100000::bigint, 15000::bigint, 84680::bigint, 30320::bigint) $$,
	'the year overview: saldo + received − paid = saldo now, only that year'
);
select is(
	(select claims_to_pay_cents from public.year_overview(2031)),
	(select coalesce(sum(amount_cents), 0)::bigint from public.expense_claims where status = 'approved'),
	'the year overview counts the approved claims still to pay'
);

select pg_temp.sign_in('mo_yakuza');
-- Since 22 November whoever may edit Evenementen reads the costs of events (migration event_team_books_event_costs,
-- in the tag migrations-before-squash); Algemeen and the year's totals stay Geld's.
select ok(
	(select count(*)::int from public.costs where event_id = pg_temp.event_id()) > 0,
	'a yakuza without Geld reads the costs of an event, through edit access to Evenementen'
);
select is((select count(*)::int from public.costs where event_id is null), 0, 'a yakuza without Geld reads no costs of Algemeen');
select results_eq(
	'select paid_cents, received_cents from public.year_overview(2031)',
	$$ values (0::bigint, 0::bigint) $$,
	'the year overview gives no numbers without Geld'
);
select throws_ok(
	$$ insert into public.money_years (year, start_balance_cents) values (2032, 1) $$,
	'42501', null, 'a yakuza without Geld sets no balance'
);


-- ---------------------------------------------------------------------------------------------------
-- Ko-fi: stored once, linked to a member, the tier from all donations ever
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();
set local role service_role;
insert into public.incomes (kind, source, amount_cents, received_on, kofi_transaction_id)
values ('kofi', 'pgtap_kofi', 500, '2031-05-01', 'pgtap-tx-1')
on conflict (kofi_transaction_id) do nothing;
insert into public.incomes (kind, source, amount_cents, received_on, kofi_transaction_id)
values ('kofi', 'pgtap_kofi', 500, '2031-05-01', 'pgtap-tx-1')
on conflict (kofi_transaction_id) do nothing;
reset role;
select is(
	(select count(*)::int from public.incomes where kofi_transaction_id = 'pgtap-tx-1'),
	1,
	'a Ko-fi donation sent twice is stored once'
);

select pg_temp.sign_in('mo_stand_staff');
select is((select tier::text from public.my_support()), null::text, 'before a link there is no tier');

select pg_temp.sign_in('mo_yakuza');
select throws_ok(
	format($$ insert into public.kofi_names (name, member_id) values ('pgtap_kofi', %s) $$, pg_temp.member_id('mo_yakuza')),
	'42501', null, 'a yakuza without Geld links no Ko-fi name'
);

select pg_temp.sign_in('mo_treasurer');
select lives_ok(
	format($$ insert into public.kofi_names (name, member_id) values ('pgtap_kofi', %s) $$, pg_temp.member_id('mo_stand_staff')),
	'the treasurer links a Ko-fi name to a member'
);
select pg_temp.sign_in('mo_stand_staff');
select is((select tier::text from public.my_support()), 'shatei', '€ 5 in total is Shatei');

select pg_temp.sign_out();
set local role service_role;
insert into public.incomes (kind, source, amount_cents, received_on, kofi_transaction_id)
values ('kofi', 'pgtap_kofi', 500, '2031-06-01', 'pgtap-tx-2');
reset role;
select pg_temp.sign_in('mo_stand_staff');
select is((select tier::text from public.my_support()), 'kaikei', 'the tier counts every donation ever: € 5 + € 5 is Kaikei, not two times Shatei');
select pg_temp.sign_out();
set local role service_role;
insert into public.incomes (kind, source, amount_cents, received_on, kofi_transaction_id)
values ('kofi', 'pgtap_kofi', 300, '2031-07-01', 'pgtap-tx-3');
reset role;
select pg_temp.sign_in('mo_stand_staff');
select is((select tier::text from public.my_support()), 'kyoudai', 'from € 12,50 in total it is Kyoudai');


-- ---------------------------------------------------------------------------------------------------
-- The Thank you wall: name and tier for anon, only for who opted in, never an amount
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();
set local role anon;
select is(
	(select count(*)::int from public.thank_you_wall() where name = 'Name Surname 2'),
	0,
	'a supporter who did not turn their name on is not on the wall'
);
reset role;
update public.members set show_on_thank_you_wall = true where discord_handle = 'mo_stand_staff';
set local role anon;
select results_eq(
	$$ select name, tier::text from public.thank_you_wall() where name = 'Name Surname 2' $$,
	$$ values ('Name Surname 2', 'kyoudai') $$,
	'anon reads the name and tier of a supporter who turned it on'
);
select throws_ok('select * from public.incomes', '42501', null, 'anon reads no incomes, so never an amount');
select throws_ok('select * from public.expense_claims', '42501', null, 'anon reads no claims');
select throws_ok('select * from public.year_overview(2031)', '42501', null, 'anon cannot ask for the year overview');
reset role;


-- ---------------------------------------------------------------------------------------------------
-- A deleted account keeps its claims but loses its bank details
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('mo_stand_staff');
select public.delete_my_account();
select pg_temp.sign_out();
select results_eq(
	$$ select iban, account_holder, description from public.expense_claims where id = pg_temp.claim_id('Treinkaartje pgtap') $$,
	$$ values (null::text, null::text, 'Treinkaartje pgtap') $$,
	'a deleted account''s claim stays, without the account number'
);

select * from finish();

rollback;
