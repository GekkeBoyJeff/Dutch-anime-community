-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.link_member_to_auth_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	discord_id text := new.raw_user_meta_data ->> 'provider_id';
begin
	if new.raw_app_meta_data ->> 'provider' is distinct from 'discord' or discord_id is null then
		return new;
	end if;

	-- Discord's display name is global_name; full_name holds the username (the handle).
	insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url)
	values (
		discord_id,
		new.id,
		coalesce(new.raw_user_meta_data -> 'custom_claims' ->> 'global_name', new.raw_user_meta_data ->> 'full_name'),
		new.raw_user_meta_data ->> 'full_name',
		new.raw_user_meta_data ->> 'avatar_url'
	)
	on conflict on constraint members_discord_id_key do update set
		auth_user_id = excluded.auth_user_id,
		discord_name = excluded.discord_name,
		discord_handle = excluded.discord_handle,
		discord_avatar_url = excluded.discord_avatar_url,
		deleted_at = null;
	return new;
end;
$function$;

COMMENT ON FUNCTION private.link_member_to_auth_user() IS 'Trigger on auth.users that links a new Discord sign-in to the members row with that Discord ID, or makes one with rank member. The Discord ID is read from raw_user_meta_data, which a user can edit later, so it is trusted only here, at creation, and only when raw_app_meta_data (which only the Auth server writes) says the provider is Discord; an e-mail sign-up with a made-up provider_id is ignored.';