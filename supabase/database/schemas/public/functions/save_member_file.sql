-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.save_member_file (
  entries jsonb
)
  RETURNS integer
  LANGUAGE sql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	with saved as (
		insert into public.members (discord_id, discord_name, discord_handle, discord_avatar_url, in_server, joined_at, last_seen_at)
		select
			entry ->> 'discord_id',
			entry ->> 'name',
			entry ->> 'handle',
			entry ->> 'avatar_url',
			coalesce((entry ->> 'in_server')::boolean, true),
			(entry ->> 'joined_at')::timestamptz,
			(entry ->> 'last_seen_at')::timestamptz
		from jsonb_array_elements(entries) as entry
		on conflict (discord_id) do update set
			discord_name = case when members.deleted_at is null then excluded.discord_name else members.discord_name end,
			discord_handle = case when members.deleted_at is null then excluded.discord_handle else members.discord_handle end,
			discord_avatar_url = case when members.deleted_at is null then excluded.discord_avatar_url else members.discord_avatar_url end,
			in_server = excluded.in_server,
			joined_at = coalesce(excluded.joined_at, members.joined_at),
			last_seen_at = coalesce(excluded.last_seen_at, members.last_seen_at)
		returning 1
	)
	select count(*)::integer from saved;
$function$;

COMMENT ON FUNCTION public.save_member_file(jsonb) IS 'For amelia-webhook alone (service_role): the people in the Discord server, matched on their Discord ID. It adds who is new and updates only the Discord fields of who is known; the rank, the member''s own profile fields and the wiped name of a deleted account stay. A function, so service_role needs no insert or update grant on the Discord ID itself, as an upsert through the Data API would.';

GRANT ALL ON FUNCTION public.save_member_file(jsonb) TO service_role;