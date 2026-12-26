-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.list_expired_files()
  RETURNS TABLE (
    bucket text,
    path   text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'receipts'
		and object.name in (
			select claim.receipt_path
			from public.expense_claims as claim
			where claim.status in ('paid', 'rejected') and claim.receipt_date < private.receipts_kept_from()
			union
			select cost.receipt_path
			from public.costs as cost
			where cost.spent_on < private.receipts_kept_from()
		)
		-- A cost made from a claim shares its receipt: the file stays while any row that still keeps it points at it.
		and not exists (
			select 1
			from public.expense_claims as claim
			where claim.receipt_path = object.name
				and (claim.status not in ('paid', 'rejected') or claim.receipt_date >= private.receipts_kept_from())
		)
		and not exists (
			select 1
			from public.costs as cost
			where cost.receipt_path = object.name and cost.spent_on >= private.receipts_kept_from()
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id in ('card-banners', 'pictionary-pictures')
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'convention-documents'
		and object.created_at < now() - interval '1 day'
		and not exists (
			select 1
			from public.convention_documents as document
			where document.storage_path = object.name
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'mail-answer-files'
		and object.created_at < now() - interval '1 day'
		and not exists (
			select 1
			from public.mail_attachments as attachment
			where attachment.storage_path = object.name
		);
$function$;

COMMENT ON FUNCTION public.list_expired_files() IS 'The files the nightly clean-up must remove that still exist: receipts past their period, every file left in card-banners and pictionary-pictures, files in convention-documents older than a day that no convention document points at, and files in mail-answer-files older than a day that no mail attachment points at. It is for the Edge Function remove-expired-files alone (service_role), which removes them through the Storage API because SQL cannot. It reads storage.objects, so a night that failed halfway finds the rest again.';

GRANT ALL ON FUNCTION public.list_expired_files() TO service_role;