-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.access_level (
  target_module public.dashboard_module
)
  RETURNS public.access
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.member_access_level(private.current_member_id(), target_module);
$function$;

COMMENT ON FUNCTION private.access_level(public.dashboard_module) IS 'The access the signed-in member has to one module, none when nobody is signed in. The RLS policies that go by module access ask this, so a change in module_access works at once, and authenticated may execute it because policies run as the signed-in member; rules that go by a role or a mailbox ask their own helper instead, such as is_web_developer() or can_use_mailbox(). Security definer so it may call member_access_level(), which no role may execute itself.';

GRANT ALL ON FUNCTION private.access_level(public.dashboard_module) TO authenticated;