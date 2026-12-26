-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_web_developer()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select exists (
		select 1
		from public.member_internal_roles as held
		where held.member_id = private.current_member_id() and held.internal_role = 'web_developer'
	);
$function$;

COMMENT ON FUNCTION private.is_web_developer() IS 'Whether the signed-in member holds the internal role web_developer, which only the oyabun gives. The policies and functions that let only a web developer add or remove pages, approve a page, give mailboxes or change DAC''s closing ask this; policies run as the signed-in member, so authenticated may execute it.';

GRANT ALL ON FUNCTION private.is_web_developer() TO authenticated;