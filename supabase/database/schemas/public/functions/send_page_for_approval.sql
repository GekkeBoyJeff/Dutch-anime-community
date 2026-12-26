-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.send_page_for_approval (
  target_version bigint,
  message        text   DEFAULT NULL::text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	version public.page_versions;
	page_title text;
	clean_message text := nullif(trim(message), '');
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_page_for_approval: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null or version.status not in ('draft', 'waiting', 'returned') then
		raise exception 'send_page_for_approval: not an open version' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'waiting', message = clean_message, return_message = null, sent_by = private.current_member_id(),
		sent_at = now()
	where id = target_version;

	select title into page_title from public.pages where id = version.page_id;

	insert into public.notifications (member_id, kind, title, body, href)
	select held.member_id, 'content', page_title || ' wacht op je',
		private.first_name(private.current_member_id()) || ' stuurde een wijziging ter goedkeuring.',
		private.page_editor_url(version.page_id)
	from public.member_internal_roles as held
	where held.internal_role = 'web_developer' and held.member_id <> private.current_member_id();
end;
$function$;

GRANT ALL ON FUNCTION public.send_page_for_approval(bigint, text) TO authenticated;