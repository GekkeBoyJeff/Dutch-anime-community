-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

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

COMMENT ON FUNCTION public.clear_removed_receipts() IS 'For the Edge Function remove-expired-files alone (service_role), after it removed files: a paid or rejected claim, or a cost, loses its receipt path when its file no longer exists and two whole money years have passed after the money year of its receipt (receipts_kept_from()).';

GRANT ALL ON FUNCTION public.clear_removed_receipts() TO service_role;