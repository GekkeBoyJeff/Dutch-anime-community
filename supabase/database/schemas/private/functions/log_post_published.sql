-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.log_post_published()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.published_by),
		'post_published',
		jsonb_build_object('post_id', new.id, 'title', new.title, 'slug', new.slug)
	);
	return new;
end;
$function$;

COMMENT ON FUNCTION private.log_post_published() IS 'Trigger that writes a step in the audit log when a post is published. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';