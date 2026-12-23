CREATE FUNCTION public.remove_member_note (
  target_note bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

GRANT ALL ON FUNCTION public.remove_member_note(bigint) TO authenticated;