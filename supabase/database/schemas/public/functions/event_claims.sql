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

GRANT ALL ON FUNCTION public.event_claims(bigint) TO authenticated;