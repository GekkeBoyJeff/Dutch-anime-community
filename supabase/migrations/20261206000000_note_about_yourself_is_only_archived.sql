-- A head yakuza, the oyabun or a web developer no longer deletes a note about themselves: they archive it, as anyone
-- else removes a note (it leaves the dossier, the row stays with who archived it and when, and the log writes the same
-- "note_removed"). That archived note about them they cannot remove at all; another of the three deletes it for good.
-- So nobody erases what was written about themselves. Notes about someone else work as before.

-- Removes a note, by who calls it:
-- - a head yakuza, the oyabun or a web developer deletes any note about someone else, active or archived;
-- - one of them archives an active note about themselves, and cannot remove it once it is archived;
-- - anyone else with edit access to Leden archives an active note they wrote themselves.
-- SECURITY DEFINER because the browser has no update or delete grant on member_notes. Anyone else cannot reach an
-- archived note: to them it is gone. Replacing the function keeps its grants.
create or replace function public.remove_member_note(target_note bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	note public.member_notes;
	is_deleter boolean := private.can_delete_notes();
begin
	if private.access_level('members') <> 'edit' then
		raise exception 'remove_member_note: only Leden with edit access removes notes' using errcode = 'insufficient_privilege';
	end if;

	select * into note from public.member_notes where id = target_note for update;

	if note.id is null or (note.archived_at is not null and not is_deleter) then
		raise exception 'remove_member_note: no such note' using errcode = 'no_data_found';
	end if;

	if is_deleter then
		if note.member_id is distinct from private.current_member_id() then
			delete from public.member_notes where id = note.id;
			return;
		end if;

		if note.archived_at is not null then
			raise exception 'remove_member_note: another deletes a note about you' using errcode = 'insufficient_privilege';
		end if;
	elsif note.written_by is distinct from private.current_member_id() then
		raise exception 'remove_member_note: you remove only your own notes' using errcode = 'insufficient_privilege';
	end if;

	update public.member_notes
	set archived_at = now(), archived_by = private.current_member_id()
	where id = note.id;
end;
$$;
