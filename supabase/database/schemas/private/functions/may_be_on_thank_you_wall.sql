-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.may_be_on_thank_you_wall(bigint) IS 'Whether a member may have their name on the Thank you wall: only who gave, so who has a Ko-fi donation under a Ko-fi name linked to them, whatever the amount. Only functions of this database call it, as their owner.';