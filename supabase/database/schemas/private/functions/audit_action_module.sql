-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.audit_action_module (
  action text
)
  RETURNS public.dashboard_module
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select (case action
		when 'warn_given' then 'members'
		when 'warn_revoked' then 'members'
		when 'ban_given' then 'members'
		when 'ban_lifted' then 'members'
		when 'note_added' then 'members'
		when 'note_removed' then 'members'
		when 'link_added' then 'members'
		when 'link_removed' then 'members'
		when 'module_access_changed' then 'manage'
		when 'internal_role_granted' then 'manage'
		when 'internal_role_revoked' then 'manage'
		when 'expense_claim_paid' then 'money'
		when 'event_published' then 'events'
		when 'post_published' then 'content'
		when 'page_version_approved' then 'content'
		when 'survey_sent' then 'content'
		when 'announcement_sent' then 'apps'
	end)::public.dashboard_module;
$function$;