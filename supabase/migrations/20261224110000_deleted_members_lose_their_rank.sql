-- Deleting your account took away your internal roles, but your rank (oyabun, yakuza …) stayed on the row. Signing in
-- with Discord again links the same row, so the old rank was back at once, before discord-sync asked Discord, and stayed
-- if that sync failed. Now a deleted member has no rank: a trigger keeps it at 'member' while deleted_at is set, also when
-- Amelia reports a role change for them. Signing in again clears deleted_at, and discord-sync sets the rank from Discord.
-- Rows that were deleted before this change lose their rank too.

-- What: keeps a deleted member at rank 'member', with no sync time.
-- Why: a deleted account leaves nothing behind; its rank is found again from Discord when the person signs in.
-- Use: the trigger keep_deleted_member_without_rank on public.members.
create function private.keep_deleted_member_without_rank()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.rank := 'member';
	new.rank_synced_at := null;
	return new;
end;
$$;

revoke all on function private.keep_deleted_member_without_rank() from public, anon, authenticated, service_role;

create trigger keep_deleted_member_without_rank
	before update of rank, deleted_at on public.members
	for each row
	when (new.deleted_at is not null)
	execute function private.keep_deleted_member_without_rank();

update public.members
set rank = 'member', rank_synced_at = null
where deleted_at is not null;
