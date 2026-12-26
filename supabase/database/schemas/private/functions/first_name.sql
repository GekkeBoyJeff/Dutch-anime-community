-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.first_name (
  target_member bigint
)
  RETURNS text
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select split_part(coalesce(member.display_name, member.discord_name), ' ', 1)
	from public.members as member
	where member.id = target_member;
$function$;