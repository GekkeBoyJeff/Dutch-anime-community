-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.log_page_version_approved()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.status <> 'live' or old.status = 'live' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	select
		coalesce(private.current_member_id(), new.decided_by),
		'page_version_approved',
		new.sent_by,
		jsonb_build_object('page_id', page.id, 'version_id', new.id, 'title', page.title, 'path', page.path)
	from public.pages as page
	where page.id = new.page_id;
	return new;
end;
$function$;

COMMENT ON FUNCTION private.log_page_version_approved() IS 'Trigger that writes a step in the audit log when a version of a page goes live. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';