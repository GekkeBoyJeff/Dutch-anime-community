CREATE FUNCTION private.is_receipt_used (
  path text
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (select 1 from public.expense_claims where receipt_path = path)
		or exists (select 1 from public.costs where receipt_path = path);
$function$;

GRANT ALL ON FUNCTION private.is_receipt_used(text) TO authenticated;