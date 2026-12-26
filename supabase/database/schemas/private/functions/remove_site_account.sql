-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.remove_site_account (
  target_member bigint
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	account uuid;
begin
	select auth_user_id into account from public.members where id = target_member;

	delete from public.member_internal_roles where member_id = target_member;
	delete from public.notifications where member_id = target_member;
	delete from public.notification_preferences where member_id = target_member;
	delete from public.push_subscriptions where member_id = target_member;
	delete from public.mail_closings where member_id = target_member;

	update public.members
	set
		auth_user_id = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		answered_card_steps = '{}',
		card_token = gen_random_uuid()
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$function$;

COMMENT ON FUNCTION private.remove_site_account(bigint) IS 'Removes the site account of a member, with what belongs only to that account and the profile fields they wrote; the person stays a member of the Discord server, with their history. The internal roles go first, while the row is still linked, so the audit log names who did it, and a new card token makes the old QR worthless.';