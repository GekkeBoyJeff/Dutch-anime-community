CREATE FUNCTION public.clear_removed_receipts()
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	cleared integer;
	cleared_costs integer;
begin
	update public.expense_claims as claim
	set receipt_path = null
	where claim.receipt_path is not null
		and claim.status in ('paid', 'rejected')
		and claim.receipt_date < private.receipts_kept_from()
		and not exists (
			select 1 from storage.objects as object
			where object.bucket_id = 'receipts' and object.name = claim.receipt_path
		);
	get diagnostics cleared = row_count;

	update public.costs as cost
	set receipt_path = null
	where cost.receipt_path is not null
		and cost.spent_on < private.receipts_kept_from()
		and not exists (
			select 1 from storage.objects as object
			where object.bucket_id = 'receipts' and object.name = cost.receipt_path
		);
	get diagnostics cleared_costs = row_count;

	return cleared + cleared_costs;
end;
$function$;

GRANT ALL ON FUNCTION public.clear_removed_receipts() TO service_role;