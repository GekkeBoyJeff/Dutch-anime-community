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

GRANT ALL ON FUNCTION public.list_expired_files() TO service_role;