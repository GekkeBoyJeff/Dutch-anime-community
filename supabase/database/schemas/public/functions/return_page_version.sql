-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.return_page_version (
  target_version bigint,
  message        text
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
	if not private.is_web_developer() then
		raise exception 'return_page_version: only the web developer sends a page back' using errcode = 'insufficient_privilege';
	end if;

	if clean_message is null then
		raise exception 'return_page_version: a word is needed' using errcode = 'check_violation';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null or version.status <> 'waiting' then
		raise exception 'return_page_version: nothing waits for approval' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'returned', return_message = clean_message, decided_by = private.current_member_id(), decided_at = now()
	where id = target_version;

	select title into page_title from public.pages where id = version.page_id;

	if version.sent_by is not null then
		insert into public.notifications (member_id, kind, title, body, href)
		values (version.sent_by, 'content', page_title || ' is teruggestuurd',
			private.first_name(private.current_member_id()) || ': “' || clean_message || '”',
			private.page_editor_url(version.page_id));
	end if;
end;
$function$;

GRANT ALL ON FUNCTION public.return_page_version(bigint, text) TO authenticated;