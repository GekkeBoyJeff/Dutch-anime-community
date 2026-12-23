CREATE FUNCTION private.may_be_on_thank_you_wall (
  target_member bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.incomes as income
		join public.kofi_names as kofi_name on kofi_name.name = income.source
		where income.kind = 'kofi' and kofi_name.member_id = target_member
	);
$function$;