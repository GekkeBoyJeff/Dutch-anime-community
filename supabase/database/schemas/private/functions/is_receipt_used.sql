-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION private.is_receipt_used(text) IS 'Whether a claim or a cost points at a receipt file, for the rule on the bucket receipts that lets a member remove their own upload only while nothing points at it. Security definer because a member reads only their own claims and no costs, while the answer must count every row.';

GRANT ALL ON FUNCTION private.is_receipt_used(text) TO authenticated;