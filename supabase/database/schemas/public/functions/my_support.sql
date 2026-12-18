CREATE FUNCTION public.my_support()
  RETURNS TABLE (
    tier                     public.supporter_tier,
    since                    date,
    total_cents              bigint,
    may_be_on_thank_you_wall boolean
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select
		private.supporter_tier(private.current_member_id()),
		min(income.received_on),
		coalesce(sum(income.amount_cents), 0),
		private.may_be_on_thank_you_wall(private.current_member_id())
	from public.incomes as income
	join public.kofi_names as kofi_name on kofi_name.name = income.source
	where income.kind = 'kofi' and kofi_name.member_id = private.current_member_id();
$function$;

GRANT ALL ON FUNCTION public.my_support() TO authenticated;