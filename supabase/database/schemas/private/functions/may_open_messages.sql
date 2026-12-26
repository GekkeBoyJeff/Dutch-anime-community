-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.may_open_messages (
  target_member_id bigint
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select private.may_hold_mailbox(target_member_id)
		or exists (
			select 1
			from public.member_internal_roles as held
			where held.member_id = target_member_id
				and held.internal_role = 'web_developer'
		);
$function$;

COMMENT ON FUNCTION private.may_open_messages(bigint) IS 'Whether a member may open Berichten: whoever may hold a mailbox, also before a web developer gives them one, and every web developer, who uses every mailbox. member_access_level() gives it as the access to Berichten, which has no cells in module_access.';