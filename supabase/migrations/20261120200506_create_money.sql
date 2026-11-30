-- Geld in the dashboard: what DAC spends (costs), what comes in (incomes, with Ko-fi donations arriving by themselves),
-- the money staff paid out of their own pocket and get back (expense claims), and the balance at the start of each year
-- (money_years), for the year overview on one A4. DAC is not a foundation yet, so there is no bookkeeping with ledgers:
-- just costs per event and Algemeen (general), incomes, and saldo + received − paid = saldo now.
--
-- Who may do what (decision "Geld"): only the hoofd yakuza, the oyabun and the treasurer (internal role) open Geld; the
-- access per module from the first migration says so, and every policy here asks private.access_level('money'). Anyone
-- from stand-staff up submits expense claims and follows their own (V29), under Jij. The site never moves money: the
-- treasurer pays in the bank app or in cash and then marks the claims paid here.
--
-- Small rules from the decisions: a claim becomes a cost only when it is paid (never at submit or approve); the treasurer
-- never approves or rejects their own claim; a supporter's tier comes from the total of all their Ko-fi donations ever
-- and stays for good. Money is kept in whole cents, so sums are exact.


-- ---------------------------------------------------------------------------------------------------
-- 1. Types
-- ---------------------------------------------------------------------------------------------------

-- What a cost was for: Print, Materiaal, Standhuur, Reizen, Vervoer, Prijzen, Hosting.
create type public.cost_category as enum ('print', 'material', 'stand_rent', 'travel', 'transport', 'prizes', 'hosting');

-- How DAC paid a cost that nobody paid out of their own pocket: from the DAC bank account or in cash.
create type public.cost_paid_with as enum ('dac_account', 'cash');

-- Where an income came from: a Ko-fi donation, a sale (stickers at the stand), a sponsor, a contribution (at the door of
-- a meetup) or something else.
create type public.income_kind as enum ('kofi', 'sale', 'sponsor', 'contribution', 'other');

-- The steps of an expense claim: submitted and waiting for the treasurer (open), approved and waiting to be paid
-- (approved, "Te betalen"), paid (paid, "Uitbetaald"), or rejected with a reason.
create type public.expense_claim_status as enum ('open', 'approved', 'rejected', 'paid');

-- The supporter tiers, from the total someone ever gave on Ko-fi: Shatei from € 5, Kaikei from € 7,50, Kyoudai from
-- € 12,50. They give the rim of the member card its metal (silver, gold, opal).
create type public.supporter_tier as enum ('shatei', 'kaikei', 'kyoudai');

-- Notifications about your own expense claim (rejected, paid). Jij › Meldingen has no switch for them: they answer
-- something you did yourself, so they are always pushed. The new value is only used inside plpgsql bodies below, which
-- read it when they run, after this migration has committed.
alter type public.notification_kind add value 'expense_claims';


-- ---------------------------------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------------------------------

-- Expense claims (declaraties): money a member paid for DAC and gets back. The photo of the receipt comes first; an
-- account number is optional, because the treasurer can also pay in cash.
create table public.expense_claims (
	id bigint generated always as identity primary key,
	-- Who claims it: the signed-in member, through the default. Kept when they delete their account; the row then shows
	-- "Verwijderd lid" (V31).
	member_id bigint not null default private.current_member_id() references public.members (id),
	-- What it was for ("Waarvoor"): an event, or null for Algemeen.
	event_id bigint references public.events (id) on delete set null,
	description text not null check (char_length(description) between 1 and 100),
	amount_cents integer not null check (amount_cents between 1 and 10000000),
	-- The date printed on the receipt.
	receipt_date date not null,
	-- The receipt's path in the private Storage bucket receipts: <member id>/<random name>.
	receipt_path text not null check (char_length(receipt_path) between 1 and 300),
	-- The account to pay it into, without spaces ("NL91ABNA0417164300"), and the name on it. Both optional: without an
	-- account the treasurer agrees with the member how they get it, such as cash at the stand.
	iban text check (iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$'),
	account_holder text check (char_length(account_holder) between 1 and 100),
	status public.expense_claim_status not null default 'open',
	submitted_at timestamptz not null default now(),
	-- Who approved or rejected it, and when.
	decided_by bigint references public.members (id) on delete set null,
	decided_at timestamptz,
	-- Why it was rejected (a short choice) and the treasurer's word to the member.
	rejection_reason text check (char_length(rejection_reason) between 1 and 100),
	rejection_message text check (char_length(rejection_message) between 1 and 1000),
	-- Who marked it paid, and when.
	paid_by bigint references public.members (id) on delete set null,
	paid_at timestamptz,
	check (account_holder is null or iban is not null),
	check ((status = 'rejected') = (rejection_reason is not null)),
	check ((status = 'paid') = (paid_at is not null))
);

create index expense_claims_member_id_idx on public.expense_claims (member_id, submitted_at desc);
create index expense_claims_status_idx on public.expense_claims (status, submitted_at);
create index expense_claims_event_id_idx on public.expense_claims (event_id);
create index expense_claims_decided_by_idx on public.expense_claims (decided_by);
create index expense_claims_paid_by_idx on public.expense_claims (paid_by);

alter table public.expense_claims enable row level security;

-- Costs: everything DAC paid, per event or Algemeen (the DAC Krant, material, hosting). A cost is either paid by DAC
-- itself (paid_with) or is a paid expense claim (expense_claim_id), made by mark_expense_claims_paid().
create table public.costs (
	id bigint generated always as identity primary key,
	-- The event it was for, or null for Algemeen. A deleted event's costs move to Algemeen; the money was still spent.
	event_id bigint references public.events (id) on delete set null,
	description text not null check (char_length(description) between 1 and 100),
	-- Null only for a paid claim until the treasurer picks a category: the claim form does not ask for one.
	category public.cost_category,
	amount_cents integer not null check (amount_cents between 1 and 10000000),
	spent_on date not null,
	paid_with public.cost_paid_with,
	expense_claim_id bigint unique references public.expense_claims (id),
	-- The invoice or receipt in the Storage bucket receipts: costs/<random name>. Optional.
	receipt_path text check (char_length(receipt_path) between 1 and 300),
	created_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now(),
	check (num_nonnulls(paid_with, expense_claim_id) = 1),
	check (category is not null or expense_claim_id is not null)
);

create index costs_spent_on_idx on public.costs (spent_on desc);
create index costs_event_id_idx on public.costs (event_id);
create index costs_created_by_idx on public.costs (created_by);

alter table public.costs enable row level security;

-- Incomes: Ko-fi donations (written by the Edge Function kofi-webhook, with the donor's Ko-fi name in source) and what
-- the treasurer adds by hand (a sponsor, sales at the stand, a contribution).
create table public.incomes (
	id bigint generated always as identity primary key,
	kind public.income_kind not null,
	-- Who it came from ("Van"): a sponsor's name, or the Ko-fi name of a donor.
	source text not null check (char_length(source) between 1 and 100),
	-- What it was ("Advertentie in de DAC Krant"). Optional.
	description text check (char_length(description) between 1 and 200),
	amount_cents integer not null check (amount_cents between 1 and 10000000),
	received_on date not null,
	-- The event it belongs to ("Bij"), or null for Algemeen.
	event_id bigint references public.events (id) on delete set null,
	-- Ko-fi's id of the payment. Unique, so a webhook that Ko-fi sends twice is stored once.
	kofi_transaction_id text unique check (char_length(kofi_transaction_id) between 1 and 100),
	created_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now(),
	check ((kind = 'kofi') = (kofi_transaction_id is not null))
);

create index incomes_received_on_idx on public.incomes (received_on desc);
create index incomes_event_id_idx on public.incomes (event_id);
create index incomes_created_by_idx on public.incomes (created_by);
-- For the supporter tier: the Ko-fi donations of one Ko-fi name.
create index incomes_kofi_source_idx on public.incomes (source) where kind = 'kofi';

alter table public.incomes enable row level security;

-- Which member a Ko-fi name belongs to. The treasurer links it once; every donation under that name, earlier and later,
-- then counts for that member's supporter tier.
create table public.kofi_names (
	name text primary key check (char_length(name) between 1 and 100),
	member_id bigint not null references public.members (id),
	linked_by bigint default private.current_member_id() references public.members (id) on delete set null,
	linked_at timestamptz not null default now()
);

create index kofi_names_member_id_idx on public.kofi_names (member_id);
create index kofi_names_linked_by_idx on public.kofi_names (linked_by);

alter table public.kofi_names enable row level security;

-- The balance on 1 January of a year, for the year overview: saldo + received − paid = saldo now.
create table public.money_years (
	year integer primary key check (year between 2000 and 2100),
	start_balance_cents integer not null check (start_balance_cents between -100000000 and 100000000),
	updated_by bigint default private.current_member_id() references public.members (id) on delete set null,
	updated_at timestamptz not null default now()
);

create index money_years_updated_by_idx on public.money_years (updated_by);

alter table public.money_years enable row level security;


-- ---------------------------------------------------------------------------------------------------
-- 3. Policies and grants
-- ---------------------------------------------------------------------------------------------------

revoke all on table public.expense_claims, public.costs, public.incomes, public.kofi_names, public.money_years
from public, anon, authenticated, service_role;

-- expense_claims: you read your own; Geld (read or edit) reads all.
create policy "Members read their own claims; Geld reads all"
on public.expense_claims for select
to authenticated
using (
	member_id = (select private.current_member_id())
	or (select private.access_level('money')) <> 'none'
);

-- expense_claims: everyone from stand-staff up submits claims (V29), in their own name, with a receipt in their own
-- folder. The status is not in the column grant, so a new claim is always open. Approving, rejecting and paying go
-- through the functions below.
create policy "Staff submit their own claims"
on public.expense_claims for insert
to authenticated
with check (
	member_id = (select private.current_member_id())
	and (select private.current_rank()) <> 'member'
	and receipt_path like (select private.current_member_id())::text || '/%'
);

grant select on public.expense_claims to authenticated;
grant insert (event_id, description, amount_cents, receipt_date, receipt_path, iban, account_holder)
on public.expense_claims to authenticated;

-- costs: Geld reads them all and edits them. A paid claim's cost keeps its link to the claim (no grant on
-- expense_claim_id), so only its category, description, event and date can be put right.
create policy "Geld reads costs"
on public.costs for select
to authenticated
using ((select private.access_level('money')) <> 'none');

create policy "Geld adds costs"
on public.costs for insert
to authenticated
with check ((select private.access_level('money')) = 'edit');

create policy "Geld changes costs"
on public.costs for update
to authenticated
using ((select private.access_level('money')) = 'edit')
with check ((select private.access_level('money')) = 'edit');

-- Only costs DAC paid itself can be removed: a paid claim is money that went to someone, so it stays.
create policy "Geld removes its own costs"
on public.costs for delete
to authenticated
using ((select private.access_level('money')) = 'edit' and expense_claim_id is null);

grant select, delete on public.costs to authenticated;
grant insert (event_id, description, category, amount_cents, spent_on, paid_with, receipt_path),
	update (event_id, description, category, amount_cents, spent_on, paid_with, receipt_path)
on public.costs to authenticated;

-- incomes: Geld reads and edits them. Ko-fi donations come only from the webhook (the secret key), so nobody adds,
-- changes or removes one from the browser.
create policy "Geld reads incomes"
on public.incomes for select
to authenticated
using ((select private.access_level('money')) <> 'none');

create policy "Geld adds incomes, except Ko-fi"
on public.incomes for insert
to authenticated
with check ((select private.access_level('money')) = 'edit' and kind <> 'kofi');

create policy "Geld changes incomes, except Ko-fi"
on public.incomes for update
to authenticated
using ((select private.access_level('money')) = 'edit' and kind <> 'kofi')
with check ((select private.access_level('money')) = 'edit' and kind <> 'kofi');

create policy "Geld removes incomes, except Ko-fi"
on public.incomes for delete
to authenticated
using ((select private.access_level('money')) = 'edit' and kind <> 'kofi');

grant select, delete on public.incomes to authenticated;
grant insert (kind, source, description, amount_cents, received_on, event_id),
	update (kind, source, description, amount_cents, received_on, event_id)
on public.incomes to authenticated;

-- The Edge Function kofi-webhook works with the secret key (service_role). It only adds Ko-fi donations. "On conflict
-- do nothing" on the transaction id also needs to read that one column, to find a donation that is already there.
grant insert (kind, source, description, amount_cents, received_on, kofi_transaction_id) on public.incomes to service_role;
grant select (kofi_transaction_id) on public.incomes to service_role;
-- created_by is filled by its default, private.current_member_id(), which gives null here: no member added it.
grant usage on schema private to service_role;
grant execute on function private.current_member_id() to service_role;

-- kofi_names: Geld reads, links and re-links them.
create policy "Geld reads Ko-fi names"
on public.kofi_names for select
to authenticated
using ((select private.access_level('money')) <> 'none');

create policy "Geld links Ko-fi names"
on public.kofi_names for insert
to authenticated
with check ((select private.access_level('money')) = 'edit');

create policy "Geld re-links Ko-fi names"
on public.kofi_names for update
to authenticated
using ((select private.access_level('money')) = 'edit')
with check ((select private.access_level('money')) = 'edit');

grant select on public.kofi_names to authenticated;
grant insert (name, member_id), update (member_id) on public.kofi_names to authenticated;

-- money_years: Geld reads and sets the balance on 1 January.
create policy "Geld reads the start balances"
on public.money_years for select
to authenticated
using ((select private.access_level('money')) <> 'none');

create policy "Geld sets a start balance"
on public.money_years for insert
to authenticated
with check ((select private.access_level('money')) = 'edit');

create policy "Geld changes a start balance"
on public.money_years for update
to authenticated
using ((select private.access_level('money')) = 'edit')
with check ((select private.access_level('money')) = 'edit');

grant select on public.money_years to authenticated;
grant insert (year, start_balance_cents), update (start_balance_cents) on public.money_years to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 4. Helpers
-- ---------------------------------------------------------------------------------------------------

-- An amount the Dutch way, for the text of a notification: 1840 → "€ 18,40", 132000 → "€ 1.320,00".
create function private.format_euros(cents integer)
returns text
language sql
immutable
set search_path = ''
as $$
	select '€ ' || translate(to_char(cents / 100.0, 'FM999,999,990.00'), ',.', '.,');
$$;

-- The first word of a member's name, as the dashboard calls people in a sentence ("Eva kijkt ernaar").
create function private.first_name(target_member bigint)
returns text
language sql
stable
security definer
set search_path = ''
as $$
	select split_part(coalesce(member.display_name, member.discord_name), ' ', 1)
	from public.members as member
	where member.id = target_member;
$$;

-- The tier for a total given on Ko-fi, in cents; null below € 5.
create function private.tier_for_total(total_cents bigint)
returns public.supporter_tier
language sql
immutable
set search_path = ''
as $$
	select case
		when total_cents >= 1250 then 'kyoudai'
		when total_cents >= 750 then 'kaikei'
		when total_cents >= 500 then 'shatei'
	end::public.supporter_tier;
$$;

-- The supporter tier of one member: from the total of every Ko-fi donation ever under the Ko-fi names linked to them,
-- so it never goes down (decided on 20 November: who gave € 10 once and € 5 now has the tier of € 15).
create function private.supporter_tier(target_member bigint)
returns public.supporter_tier
language sql
stable
security definer
set search_path = ''
as $$
	select private.tier_for_total(coalesce(sum(income.amount_cents), 0))
	from public.incomes as income
	join public.kofi_names as kofi_name on kofi_name.name = income.source
	where income.kind = 'kofi' and kofi_name.member_id = target_member;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 5. What the dashboard and the site call
-- ---------------------------------------------------------------------------------------------------

-- RPC for the member card: the signed-in member's own supporter tier, or null. Security definer because a member may
-- not read incomes; it only ever answers about the caller.
create function public.my_supporter_tier()
returns public.supporter_tier
language sql
stable
security definer
set search_path = ''
as $$
	select private.supporter_tier(private.current_member_id());
$$;

-- RPC for the public Thank you wall on Steun DAC: the name and tier of every supporter who turned their name on under
-- Jij (show_on_thank_you_wall). Anyone may call it, also without signing in, so it returns only those two things:
-- never an amount, a Ko-fi name or anyone who did not opt in.
create function public.thank_you_wall()
returns table (name text, tier public.supporter_tier)
language sql
stable
security definer
set search_path = ''
as $$
	select supporter.name, supporter.tier
	from (
		select coalesce(member.display_name, member.discord_name) as name, private.supporter_tier(member.id) as tier
		from public.members as member
		where member.show_on_thank_you_wall and member.auth_user_id is not null
	) as supporter
	where supporter.tier is not null
	order by supporter.tier desc, supporter.name;
$$;

-- RPC: names and photos of members that Geld shows (who claimed, who decided, who a Ko-fi name belongs to). Only Leden
-- may read the members table, so Geld gets exactly these through here. A claimant gets the names of who decided on
-- and paid their own claims ("Afgekeurd door Eva").
create function public.money_people(member_ids bigint[])
returns table (member_id bigint, name text, avatar_url text, handle text, tier public.supporter_tier)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle,
		private.supporter_tier(member.id)
	from public.members as member
	where member.id = any (member_ids)
		and (
			private.access_level('money') <> 'none'
			or member.id in (
				select claim.decided_by from public.expense_claims as claim where claim.member_id = private.current_member_id()
				union
				select claim.paid_by from public.expense_claims as claim where claim.member_id = private.current_member_id()
			)
		);
$$;

-- RPC for "Ko-fi-naam koppelen": finds members by name or Discord handle. Only for Geld with edit access.
create function public.search_money_members(search text)
returns table (member_id bigint, name text, avatar_url text, handle text, rank public.member_rank)
language sql
stable
security definer
set search_path = ''
as $$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle,
		member.rank
	from public.members as member
	where private.access_level('money') = 'edit'
		and member.auth_user_id is not null
		and char_length(trim(search)) >= 2
		and (
			coalesce(member.display_name, member.discord_name) ilike '%' || trim(search) || '%'
			or member.discord_handle ilike '%' || trim(search) || '%'
		)
	order by 2
	limit 8;
$$;

-- RPC for the claim form and a claim's steps: the first name of the treasurer ("Eva krijgt een melding"), or null
-- when nobody holds the role. With several, the one who has it longest.
create function public.treasurer_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
	select private.first_name(held.member_id)
	from public.member_internal_roles as held
	where held.internal_role = 'treasurer' and private.current_member_id() is not null
	order by held.granted_at
	limit 1;
$$;

-- RPC for Geld: approves an open claim, which then waits to be paid ("Te betalen"). The treasurer never decides on
-- their own claim (decision "Kleine punten"): someone else with Geld does. Security definer because nobody may update
-- a claim directly; the checks below are the rules.
create function public.approve_expense_claim(target_claim bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	claim public.expense_claims;
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'approve_expense_claim: only Geld approves claims' using errcode = 'insufficient_privilege';
	end if;

	select * into claim from public.expense_claims where id = target_claim for update;

	if claim.id is null or claim.status <> 'open' then
		raise exception 'approve_expense_claim: claim % is not open', target_claim using errcode = 'check_violation';
	end if;

	if claim.member_id = private.current_member_id() then
		raise exception 'approve_expense_claim: nobody decides on their own claim' using errcode = 'insufficient_privilege';
	end if;

	update public.expense_claims
	set status = 'approved', decided_by = private.current_member_id(), decided_at = now()
	where id = target_claim;
end;
$$;

-- RPC for Geld: rejects an open or approved claim with a reason and an optional word to the member, who gets a push.
-- Not your own claim, as with approving.
create function public.reject_expense_claim(target_claim bigint, reason text, message text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	claim public.expense_claims;
	clean_message text := nullif(trim(message), '');
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'reject_expense_claim: only Geld rejects claims' using errcode = 'insufficient_privilege';
	end if;

	select * into claim from public.expense_claims where id = target_claim for update;

	if claim.id is null or claim.status not in ('open', 'approved') then
		raise exception 'reject_expense_claim: claim % cannot be rejected', target_claim using errcode = 'check_violation';
	end if;

	if claim.member_id = private.current_member_id() then
		raise exception 'reject_expense_claim: nobody decides on their own claim' using errcode = 'insufficient_privilege';
	end if;

	update public.expense_claims
	set
		status = 'rejected',
		decided_by = private.current_member_id(),
		decided_at = now(),
		rejection_reason = trim(reason),
		rejection_message = clean_message
	where id = target_claim;

	insert into public.notifications (member_id, kind, title, body, href)
	values (
		claim.member_id,
		'expense_claims',
		'Je declaratie is afgekeurd',
		private.first_name(private.current_member_id()) || ': “' || coalesce(clean_message, trim(reason)) || '”',
		'/dashboard/jij/declaraties/declaratie/?id=' || claim.id
	);
end;
$$;

-- RPC for Geld: marks approved claims as paid, after the treasurer paid them in the bank app or in cash. Each becomes a
-- cost under its event (or Algemeen) at that moment, never earlier, and its member gets a push. All or nothing: one
-- claim that is not approved stops the whole call. Paying your own approved claim is allowed: someone else approved it.
-- Returns how many were marked paid.
create function public.mark_expense_claims_paid(target_claims bigint[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	claim public.expense_claims;
	marked integer := 0;
begin
	if private.access_level('money') <> 'edit' then
		raise exception 'mark_expense_claims_paid: only Geld pays claims' using errcode = 'insufficient_privilege';
	end if;

	for claim in
		select * from public.expense_claims where id = any (target_claims) order by id for update
	loop
		if claim.status <> 'approved' then
			raise exception 'mark_expense_claims_paid: claim % is not approved', claim.id using errcode = 'check_violation';
		end if;

		update public.expense_claims
		set status = 'paid', paid_by = private.current_member_id(), paid_at = now()
		where id = claim.id;

		insert into public.costs (event_id, description, amount_cents, spent_on, expense_claim_id, created_by)
		values (claim.event_id, claim.description, claim.amount_cents, claim.receipt_date, claim.id, private.current_member_id());

		insert into public.notifications (member_id, kind, title, body, href)
		values (
			claim.member_id,
			'expense_claims',
			'Je declaratie is betaald',
			case
				when claim.iban is null then private.format_euros(claim.amount_cents) || ' voor ' || claim.description || ', contant.'
				else private.format_euros(claim.amount_cents) || ' voor ' || claim.description || ' staat op je rekening.'
			end,
			'/dashboard/jij/declaraties/declaratie/?id=' || claim.id
		);

		marked := marked + 1;
	end loop;

	if marked <> coalesce(cardinality(target_claims), 0) then
		raise exception 'mark_expense_claims_paid: not every claim was found' using errcode = 'no_data_found';
	end if;

	return marked;
end;
$$;

-- RPC for Jaaroverzicht and Kosten: the money of one year. Saldo + received − paid = saldo now, and the approved claims
-- still to pay. Security invoker: it reads through the policies above, so only Geld gets numbers out of it.
create function public.year_overview(target_year integer)
returns table (
	start_balance_cents bigint,
	received_cents bigint,
	paid_cents bigint,
	end_balance_cents bigint,
	claims_to_pay_cents bigint
)
language sql
stable
set search_path = ''
as $$
	with totals as (
		select
			coalesce((select money_year.start_balance_cents from public.money_years as money_year where money_year.year = target_year), 0)::bigint as start_balance,
			coalesce((select sum(income.amount_cents) from public.incomes as income where extract(year from income.received_on) = target_year), 0)::bigint as received,
			coalesce((select sum(cost.amount_cents) from public.costs as cost where extract(year from cost.spent_on) = target_year), 0)::bigint as paid,
			coalesce((select sum(claim.amount_cents) from public.expense_claims as claim where claim.status = 'approved'), 0)::bigint as to_pay
	)
	select start_balance, received, paid, start_balance + received - paid, to_pay
	from totals;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Triggers: a new claim, a deleted account
-- ---------------------------------------------------------------------------------------------------

-- When a claim is submitted, the treasurer gets a notification ("Eva krijgt een melding"). Without a treasurer nobody
-- is told; Geld still shows it under Open.
create function private.notify_new_expense_claim()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.notifications (member_id, kind, title, body, href)
	select held.member_id, 'expense_claims', 'Nieuwe declaratie van ' || private.first_name(new.member_id),
		new.description || ' · ' || private.format_euros(new.amount_cents),
		'/dashboard/geld/declaraties/declaratie/?id=' || new.id
	from public.member_internal_roles as held
	where held.internal_role = 'treasurer' and held.member_id <> new.member_id;

	return new;
end;
$$;

create trigger notify_new_expense_claim
after insert on public.expense_claims
for each row execute function private.notify_new_expense_claim();

-- When a member's account goes (delete_my_account), their claims stay for the books (V31) but their bank details go:
-- an account number is personal, and a claim still to pay is then settled in cash.
create function private.clear_bank_details_of_deleted_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	update public.expense_claims set iban = null, account_holder = null where member_id = new.id;
	return new;
end;
$$;

create trigger clear_bank_details_of_deleted_account
after update of auth_user_id on public.members
for each row
when (old.auth_user_id is not null and new.auth_user_id is null)
execute function private.clear_bank_details_of_deleted_account();


-- ---------------------------------------------------------------------------------------------------
-- 7. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.format_euros(integer),
	private.first_name(bigint),
	private.tier_for_total(bigint),
	private.supporter_tier(bigint),
	private.notify_new_expense_claim(),
	private.clear_bank_details_of_deleted_account(),
	public.my_supporter_tier(),
	public.thank_you_wall(),
	public.money_people(bigint[]),
	public.search_money_members(text),
	public.treasurer_name(),
	public.approve_expense_claim(bigint),
	public.reject_expense_claim(bigint, text, text),
	public.mark_expense_claims_paid(bigint[]),
	public.year_overview(integer)
from public, anon, authenticated, service_role;

grant execute on function
	public.my_supporter_tier(),
	public.money_people(bigint[]),
	public.search_money_members(text),
	public.treasurer_name(),
	public.approve_expense_claim(bigint),
	public.reject_expense_claim(bigint, text, text),
	public.mark_expense_claims_paid(bigint[]),
	public.year_overview(integer)
to authenticated;

-- The Thank you wall is public: the site shows it to everyone.
grant execute on function public.thank_you_wall() to anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 8. Receipts
-- ---------------------------------------------------------------------------------------------------

-- Photos and pdfs of receipts and invoices. Private: a receipt can show an address or a bank card, so the dashboard
-- opens it through a signed link that works for a short while. A member uploads into their own folder (their member
-- id); Geld uploads invoices for its own costs into costs/. Nobody replaces or removes a claim's receipt, so what was
-- approved stays what was submitted.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']);

create policy "Members read their own receipts; Geld reads all"
on storage.objects for select
to authenticated
using (
	bucket_id = 'receipts'
	and (
		(storage.foldername(name))[1] = (select private.current_member_id())::text
		or (select private.access_level('money')) <> 'none'
	)
);

create policy "Staff upload receipts; Geld uploads invoices"
on storage.objects for insert
to authenticated
with check (
	bucket_id = 'receipts'
	and (
		((storage.foldername(name))[1] = (select private.current_member_id())::text and (select private.current_rank()) <> 'member')
		or ((storage.foldername(name))[1] = 'costs' and (select private.access_level('money')) = 'edit')
	)
);

create policy "Geld removes invoices of its costs"
on storage.objects for delete
to authenticated
using (
	bucket_id = 'receipts'
	and (storage.foldername(name))[1] = 'costs'
	and (select private.access_level('money')) = 'edit'
);
