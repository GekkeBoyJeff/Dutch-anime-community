-- The costs of one event, inside that event (decision "Kosten in een evenement", 22 November): the event team (edit
-- access to Evenementen, such as the event manager) gets a Kosten tab in an event with what it cost, the claims for it
-- that are still open, and "Kosten toevoegen". This goes before V29 ("zonder Geld geen kosten"), only for the costs of
-- an event: Algemeen (the DAC Krant, hosting), incomes, the year overview and paying claims stay with Geld.
--
-- What the event team may do:
--   costs           read the costs of every event, and add a cost to an event. Changing and removing stay with Geld.
--   receipts        upload an invoice into costs/, and read back the ones they uploaded themselves.
--   event_claims()  the claims for one event, without the account number: an RPC, because RLS cannot hide a column
--                   from one group only, and the account number is not for the event team.


-- ---------------------------------------------------------------------------------------------------
-- 1. Costs
-- ---------------------------------------------------------------------------------------------------

create policy "The event team reads the costs of events"
on public.costs for select
to authenticated
using (event_id is not null and (select private.access_level('events')) = 'edit');

create policy "The event team adds costs to an event"
on public.costs for insert
to authenticated
with check (event_id is not null and (select private.access_level('events')) = 'edit');


-- ---------------------------------------------------------------------------------------------------
-- 2. Invoices
-- ---------------------------------------------------------------------------------------------------

-- An invoice goes into costs/ like Geld's. Storage stores who uploaded it in owner_id; the upload reads its own row
-- back, so the event team reads the invoices they uploaded themselves, and no others.
create policy "The event team uploads invoices for event costs"
on storage.objects for insert
to authenticated
with check (
	bucket_id = 'receipts'
	and (storage.foldername(name))[1] = 'costs'
	and (select private.access_level('events')) = 'edit'
);

create policy "The event team reads the invoices they uploaded"
on storage.objects for select
to authenticated
using (
	bucket_id = 'receipts'
	and (storage.foldername(name))[1] = 'costs'
	and owner_id = (select auth.uid())::text
	and (select private.access_level('events')) = 'edit'
);


-- ---------------------------------------------------------------------------------------------------
-- 3. The claims of one event
-- ---------------------------------------------------------------------------------------------------

-- RPC for an event's Kosten tab: every claim for this event that is not rejected, with who claimed it. A paid claim
-- is also a cost (its cost points at it), so the tab says "Yuki, declaratie betaald" beside that cost; an open or
-- approved one is not a cost yet and shows as "declaratie open". For the event team and Geld; anyone else gets no
-- rows. Security definer because the event team may not read expense_claims or members themselves.
create function public.event_claims(target_event bigint)
returns table (
	claim_id bigint,
	description text,
	amount_cents integer,
	receipt_date date,
	status public.expense_claim_status,
	member_id bigint,
	name text
)
language sql
stable
security definer
set search_path = ''
as $$
	select claim.id, claim.description, claim.amount_cents, claim.receipt_date, claim.status, claim.member_id,
		coalesce(member.display_name, member.discord_name, 'Verwijderd lid')
	from public.expense_claims as claim
	left join public.members as member on member.id = claim.member_id
	where claim.event_id = target_event
		and claim.status <> 'rejected'
		and (private.access_level('events') = 'edit' or private.access_level('money') <> 'none')
	order by claim.receipt_date desc, claim.id desc;
$$;

revoke all on function public.event_claims(bigint) from public, anon;
grant execute on function public.event_claims(bigint) to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 4. The year overview stays Geld's
-- ---------------------------------------------------------------------------------------------------

-- year_overview() reads the tables as the one who calls it. Now that the event team reads the costs of events, it
-- would add those up for them as "paid"; the year overview is Geld's, so without Geld every total stays 0.
create or replace function public.year_overview(target_year integer)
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
			coalesce((
				select sum(cost.amount_cents)
				from public.costs as cost
				where extract(year from cost.spent_on) = target_year and (select private.access_level('money')) <> 'none'
			), 0)::bigint as paid,
			coalesce((select sum(claim.amount_cents) from public.expense_claims as claim where claim.status = 'approved'), 0)::bigint as to_pay
	)
	select start_balance, received, paid, start_balance + received - paid, to_pay
	from totals;
$$;
