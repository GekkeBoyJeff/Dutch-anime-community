-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.event_claims (
  target_event bigint
)
  RETURNS TABLE (
    claim_id     bigint,
    description  text,
    amount_cents integer,
    receipt_date date,
    status       public.expense_claim_status,
    member_id    bigint,
    name         text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select claim.id, claim.description, claim.amount_cents, claim.receipt_date, claim.status, claim.member_id,
		coalesce(member.display_name, member.discord_name, 'Verwijderd lid')
	from public.expense_claims as claim
	left join public.members as member on member.id = claim.member_id
	where claim.event_id = target_event
		and claim.status <> 'rejected'
		and (private.access_level('events') = 'edit' or private.access_level('money') <> 'none')
	order by claim.receipt_date desc, claim.id desc;
$function$;

COMMENT ON FUNCTION public.event_claims(bigint) IS 'The claims for one event that are not rejected, with who claimed them, for the event team and Geld; anyone else gets no rows. Security definer because the event team may not read expense_claims or members, and it never gives the account number, which RLS cannot hide from one group only.';

GRANT ALL ON FUNCTION public.event_claims(bigint) TO authenticated;