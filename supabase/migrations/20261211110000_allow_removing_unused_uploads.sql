-- A file nothing points at may now be removed by whoever may upload it, so an upload whose save fails does not stay
-- behind: a member removes their own receipt while no claim or cost points at it (a claim that could not be submitted),
-- and whoever may change Apps removes a Pictionary picture no hint shows (a save that failed, or a picture a hint no
-- longer uses). What a row points at stays: what was approved stays what was submitted, and a hint never loses its
-- picture.

-- Whether a claim or a cost points at this receipt. SECURITY DEFINER because a member reads only their own claims and
-- no costs, while the answer must count every row.
create function private.is_receipt_used(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select exists (select 1 from public.expense_claims where receipt_path = path)
		or exists (select 1 from public.costs where receipt_path = path);
$$;

-- Whether a hint shows this picture. A hint holds the public address of the picture's original file; each width is a
-- file of its own, named after the original with "-<width>" before the extension (src/lib/imageWidths.mjs), so a width
-- belongs to the hint that shows its original. The original's name is a random UUID, whose last part has twelve
-- characters, so a dash with one to five digits before the extension is always a width. Its only caller may change Apps
-- and so reads every hint.
create function private.is_pictionary_picture_used(file_name text)
returns boolean
language sql
stable
set search_path = ''
as $$
	select exists (
		select 1
		from public.pictionary_anime as anime, jsonb_array_elements(anime.hints) as hint
		where hint ->> 'picture' like '%/pictionary-pictures/' || regexp_replace(file_name, '-[0-9]{1,5}(\.[a-z0-9]+)$', '\1')
	);
$$;

revoke all on function
	private.is_receipt_used(text),
	private.is_pictionary_picture_used(text)
from public, anon, authenticated, service_role;

grant execute on function
	private.is_receipt_used(text),
	private.is_pictionary_picture_used(text)
to authenticated;

create policy "Members remove their own receipt no claim or cost points at"
on storage.objects for delete
to authenticated
using (
	bucket_id = 'receipts'
	and (storage.foldername(name))[1] = (select private.current_member_id())::text
	and not private.is_receipt_used(name)
);

-- The Storage API needs to read a file's row to remove it; the public address needs no policy.
create policy "Apps editors read Pictionary pictures"
on storage.objects for select
to authenticated
using (
	bucket_id = 'pictionary-pictures'
	and (select private.access_level('apps')) = 'edit'
);

create policy "Apps editors remove Pictionary pictures no hint shows"
on storage.objects for delete
to authenticated
using (
	bucket_id = 'pictionary-pictures'
	and (select private.access_level('apps')) = 'edit'
	and not private.is_pictionary_picture_used(name)
);
