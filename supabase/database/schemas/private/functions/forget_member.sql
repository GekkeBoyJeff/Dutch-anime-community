CREATE FUNCTION private.forget_member (
  target_member bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	perform private.remove_site_account(target_member);

	update public.scans set member_id = null where member_id = target_member;
	delete from public.signups where member_id = target_member and status <> 'signed_up';
	update public.signups set member_id = null where member_id = target_member;
	delete from public.staff where member_id = target_member;
	update public.survey_responses
	set member_id = null, discord_handle = null, mode = 'anonymous'
	where member_id = target_member;
	delete from public.survey_participants where member_id = target_member;
	delete from public.kofi_names where member_id = target_member;

	update public.members
	set
		discord_name = 'Verwijderd lid',
		discord_handle = '',
		discord_avatar_url = null,
		deleted_at = now()
	where id = target_member;
end;
$function$;