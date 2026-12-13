-- The documents of a convention go when the convention goes, and the nightly clean-up removes the files that no
-- document points at any more.
--
-- Removing a convention now removes the documents of its editions too: they are shown only on the convention's tab
-- "Documenten" and under "Praktisch" of an edition that has a convention, so without it nobody would find them. Its
-- editions still stay under Evenementen without a convention.
--
-- The file of a document lives in the private Storage bucket convention-documents, which SQL cannot delete from. The
-- dashboard removes a file right after its document ("Verwijderen"), but a document that goes in a cascade (with its
-- convention, or with its edition when the event team removes a con, which may not touch the bucket) leaves its file
-- behind. list_expired_files() now also names every file in that bucket that no document points at, so the Edge
-- Function remove-expired-files removes it the next night. A file younger than a day is left alone: an upload puts the
-- file there just before it writes the document's row.


-- ---------------------------------------------------------------------------------------------------
-- 1. Removing a convention removes the documents of its editions
-- ---------------------------------------------------------------------------------------------------

-- Trigger before a convention is removed, while its editions still point at it (the foreign key empties their
-- convention_id only after the row is gone). SECURITY DEFINER, because the caller may not see every edition: a draft con
-- is hidden from Cons without edit access to Evenementen, and its documents must go as well. Only who may remove the
-- convention reaches this (the policy "Cons removes conventions").
create function private.remove_convention_documents()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	delete from public.convention_documents as document
	using public.con_editions as edition
	where edition.event_id = document.event_id
		and edition.convention_id = old.id;

	return old;
end;
$$;

revoke all on function private.remove_convention_documents() from public, anon, authenticated, service_role;

create trigger remove_convention_documents
before delete on public.conventions
for each row execute function private.remove_convention_documents();


-- ---------------------------------------------------------------------------------------------------
-- 2. The files the clean-up removes through the Storage API
-- ---------------------------------------------------------------------------------------------------

-- RPC for remove-expired-files only (service role): the files past their period that still exist, read from
-- storage.objects so a night that failed halfway simply finds the rest again. Receipts of paid or rejected claims and of
-- costs two years after their money year (a claim's money year is its receipt date, a cost's the day it was spent), as
-- long as no row still inside its period points at the same file; every banner in the folder of a member without a site
-- account (only a signed-in member can upload one); and every file of a convention's documents older than a day that no
-- document points at. The same as before, with the last part added; create or replace keeps its grants.
create or replace function public.list_expired_files()
returns table (bucket text, path text)
language sql
stable
security definer
set search_path = ''
as $$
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
	where object.bucket_id = 'card-banners'
		and not exists (
			select 1
			from public.members as member
			where member.id::text = split_part(object.name, '/', 1) and member.auth_user_id is not null
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'convention-documents'
		and object.created_at < now() - interval '1 day'
		and not exists (
			select 1
			from public.convention_documents as document
			where document.storage_path = object.name
		);
$$;
