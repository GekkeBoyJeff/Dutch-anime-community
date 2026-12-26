-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.supporter_tier (
  target_member bigint
)
  RETURNS public.supporter_tier
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.tier_for_total(coalesce(sum(income.amount_cents), 0))
	from public.incomes as income
	join public.kofi_names as kofi_name on kofi_name.name = income.source
	where income.kind = 'kofi' and kofi_name.member_id = target_member;
$function$;