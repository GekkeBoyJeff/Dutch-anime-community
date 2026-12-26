-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.moderation_is_kept (
  target_member bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select coalesce((
		select member.in_server
			or member.last_seen_at is null
			or member.last_seen_at >= now() - interval '5 years'
			or exists (select 1 from public.bans as ban where ban.member_id = member.id and ban.lifted_at is null)
		from public.members as member
		where member.id = target_member
	), true);
$function$;